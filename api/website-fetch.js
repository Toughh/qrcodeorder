
import https from "node:https";
import dns from "node:dns/promises";
import net from "node:net";
import { timingSafeEqual } from "node:crypto";

const TIMEOUT_MS = 15000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 3;


function isPublicIPv4(ip) {
    if (net.isIP(ip) !== 4) return false;

    const parts = ip.split(".").map(Number);

    if (
        parts.length !== 4 ||
        parts.some(part =>
            !Number.isInteger(part) ||
            part < 0 ||
            part > 255
        )
    ) {
        return false;
    }

    const address =
        (
            (parts[0] << 24) |
            (parts[1] << 16) |
            (parts[2] << 8) |
            parts[3]
        ) >>> 0;

    const blockedRanges = [
        ["0.0.0.0", 8],
        ["10.0.0.0", 8],
        ["100.64.0.0", 10],
        ["127.0.0.0", 8],
        ["169.254.0.0", 16],
        ["172.16.0.0", 12],
        ["192.0.0.0", 24],
        ["192.0.2.0", 24],
        ["192.31.196.0", 24],
        ["192.52.193.0", 24],
        ["192.88.99.0", 24],
        ["192.168.0.0", 16],
        ["192.175.48.0", 24],
        ["198.18.0.0", 15],
        ["198.51.100.0", 24],
        ["203.0.113.0", 24],
        ["224.0.0.0", 4],
        ["240.0.0.0", 4]
    ];

    for (const [network, prefix] of blockedRanges) {
        const networkParts = network.split(".").map(Number);

        const networkAddress =
            (
                (networkParts[0] << 24) |
                (networkParts[1] << 16) |
                (networkParts[2] << 8) |
                networkParts[3]
            ) >>> 0;

        const mask = (0xFFFFFFFF << (32 - prefix)) >>> 0;

        if ((address & mask) === (networkAddress & mask)) {
            return false;
        }
    }

    return true;
}

async function resolveSafeIPv4(hostname) {
    if (net.isIP(hostname) === 4) {
        if (!isPublicIPv4(hostname)) {
            throw new Error("BLOCKED_IP_ADDRESS");
        }
        return hostname;
    }

    if (net.isIP(hostname) === 6) {
        throw new Error("IPV6_DESTINATIONS_NOT_SUPPORTED");
    }

    const records = await dns.lookup(hostname, {
        all: true,
        verbatim: true
    });

    const ipv4 = records.filter(r => r.family === 4);

    if (!ipv4.length) {
        throw new Error("NO_PUBLIC_IPV4_ADDRESS");
    }

    if (ipv4.some(r => !isPublicIPv4(r.address))) {
        throw new Error("BLOCKED_DNS_RESOLUTION");
    }

    return ipv4[0].address;
}

function validateUrl(value) {
    let url;

    try {
        url = new URL(value);
    } catch {
        throw new Error("INVALID_URL");
    }

    if (url.protocol !== "https:") {
        throw new Error("HTTPS_REQUIRED");
    }

    if (url.username || url.password) {
        throw new Error("URL_CREDENTIALS_NOT_ALLOWED");
    }

    if (url.port && url.port !== "443") {
        throw new Error("UNSUPPORTED_PORT");
    }

    const hostname = url.hostname.toLowerCase().replace(/\.$/, "");

    if (
        hostname.startsWith("[") ||
        hostname.endsWith("]") ||
        hostname.includes(":")
    ) {
        throw new Error("IPV6_DESTINATIONS_NOT_SUPPORTED");
    }

    if (
        !hostname ||
        hostname === "localhost" ||
        hostname.endsWith(".localhost") ||
        hostname.endsWith(".local") ||
        hostname.endsWith(".internal") ||
        hostname === "metadata.google.internal"
    ) {
        throw new Error("BLOCKED_HOSTNAME");
    }

    url.hostname = hostname;

    return url;
}

function requestPinned(url, pinnedIP) {
    return new Promise((resolve, reject) => {
        const options = {
            protocol: "https:",
            hostname: url.hostname,
            port: 443,
            path: url.pathname + url.search,
            method: "GET",
            headers: {
                "User-Agent": "QRRestaurantMenuImporter/1.0",
                "Accept": "text/html,application/xhtml+xml",
                "Accept-Encoding": "identity"
            },
            servername: url.hostname,
            rejectUnauthorized: true,
            lookup: (hostname, lookupOptions, callback) => {
                if (lookupOptions && lookupOptions.all) {
                    callback(null, [{
                        address: pinnedIP,
                        family: 4
                    }]);
                } else {
                    callback(null, pinnedIP, 4);
                }
            }
        };

        const request = https.request(options, response => {
            const status = response.statusCode || 0;

            if ([301, 302, 303, 307, 308].includes(status)) {
                const location = response.headers.location;
                response.resume();

                resolve({
                    status,
                    location,
                    body: ""
                });
                return;
            }

            const contentType = String(
                response.headers["content-type"] || ""
            ).toLowerCase();

            if (
                status < 200 ||
                status >= 300 ||
                !(
                    contentType.includes("text/html") ||
                    contentType.includes("application/xhtml+xml")
                )
            ) {
                response.resume();

                resolve({
                    status,
                    error: "UNSUPPORTED_RESPONSE",
                    contentType
                });
                return;
            }

            const declaredLength = Number(
                response.headers["content-length"] || 0
            );

            if (
                declaredLength &&
                declaredLength > MAX_RESPONSE_BYTES
            ) {
                response.destroy();
                reject(new Error("RESPONSE_TOO_LARGE"));
                return;
            }

            let body = "";
            let size = 0;

            response.on("data", chunk => {
                size += chunk.length;

                if (size > MAX_RESPONSE_BYTES) {
                    response.destroy(
                        new Error("RESPONSE_TOO_LARGE")
                    );
                    return;
                }

                body += chunk.toString("utf8");
            });

            response.on("end", () => {
                resolve({
                    status,
                    contentType,
                    body
                });
            });

            response.on("error", reject);
        });

        request.setTimeout(TIMEOUT_MS, () => {
            request.destroy(new Error("REQUEST_TIMEOUT"));
        });

        request.on("error", reject);
        request.end();
    });
}

function extractText(html) {
    return html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
        .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ")
        .replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<(br|\/p|\/div|\/li|\/tr|\/h[1-6])\b[^>]*>/gi, "\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&#(\d+);/g, (_, n) =>
            String.fromCodePoint(Number(n))
        )
        .replace(/\s+/g, " ")
        .trim();
}

async function fetchWebsite(startUrl) {
    let currentUrl = validateUrl(startUrl);

    for (let attempt = 0; attempt <= MAX_REDIRECTS; attempt++) {
        const pinnedIP = await resolveSafeIPv4(currentUrl.hostname);

        const result = await requestPinned(
            currentUrl,
            pinnedIP
        );

        if (result.location) {
            if (attempt === MAX_REDIRECTS) {
                throw new Error("TOO_MANY_REDIRECTS");
            }

            currentUrl = validateUrl(
                new URL(result.location, currentUrl).toString()
            );

            continue;
        }

        if (result.error) {
            throw new Error(result.error);
        }

        const extractedText = extractText(result.body);

        if (!extractedText) {
            throw new Error("NO_PAGE_TEXT_FOUND");
        }

        return {
            finalUrl: currentUrl.toString(),
            statusCode: result.status,
            contentType: result.contentType,
            extractedText,
            extractedTextLength: extractedText.length
        };
    }

    throw new Error("WEBSITE_FETCH_FAILED");
}

export default async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");

    if (req.method !== "POST") {
        return res.status(405).json({
            success: false,
            code: "METHOD_NOT_ALLOWED"
        });
    }

    const expectedKey = process.env.WEBSITE_FETCH_API_KEY || "";
    const suppliedKey = String(
        req.headers.authorization || ""
    ).replace(/^Bearer\s+/i, "");

    if (
        !expectedKey ||
        !suppliedKey ||
        Buffer.byteLength(expectedKey) !== Buffer.byteLength(suppliedKey) ||
        !timingSafeEqual(
            Buffer.from(expectedKey),
            Buffer.from(suppliedKey)
        )
    ) {
        return res.status(401).json({
            success: false,
            code: "UNAUTHORIZED"
        });
    }

    try {
        const body = req.body || {};
        const websiteUrl = String(body.url || "").trim();

        if (!websiteUrl || websiteUrl.length > 2048) {
            return res.status(400).json({
                success: false,
                code: "INVALID_URL"
            });
        }

        const result = await fetchWebsite(websiteUrl);

        return res.status(200).json({
            success: true,
            code: "WEBSITE_CONTENT_EXTRACTED",
            source: "website",
            ...result
        });

    } catch (error) {
        const code = String(error.message || "WEBSITE_FETCH_FAILED");

        const status = code === "REQUEST_TIMEOUT" ? 504
            : code === "RESPONSE_TOO_LARGE" ? 413
                : code === "UNSUPPORTED_RESPONSE" ? 422
                    : 400;

        return res.status(status).json({
            success: false,
            code,
            message: "Website retrieval could not be completed safely."
        });
    }
}
