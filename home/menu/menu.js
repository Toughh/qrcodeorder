/* =========================================================
   QR RESTAURANT SAAS - PREMIUM MENU MANAGEMENT
   Backend: POST /owner-menu-manage
   ========================================================= */

const MENU_WEBHOOK =
    `${N8N_BASE_URL}/owner-menu-manage`;

const SESSION_TOKEN_KEY =
    "qro_session_token";

const SESSION_DATA_KEY =
    "qro_session_data";


/* =========================================================
   STATE
   ========================================================= */

const state = {

    items: [],

    branches: [],

    metrics: {},

    editing: null,

    confirmAction: null,

    currentBranchId: "",

    userName: "",

    currency: "AED"

};


/* =========================================================
   HELPERS
   ========================================================= */

const $ = id =>
    document.getElementById(id);


const esc = value =>
    String(value ?? "").replace(
        /[&<>"']/g,
        c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[c])
    );


/* =========================================================
   AVAILABILITY
   ========================================================= */

const isAvailable = value =>

    value === true ||

    String(value ?? "")
        .toLowerCase() === "true" ||

    String(value ?? "")
        .toLowerCase() === "checked";


/* =========================================================
   ITEM ID
   Handles normal ItemID + BOM ItemID
   ========================================================= */

const itemIdOf = item =>

    String(
        item.ItemID ||
        item["\ufeffItemID"] ||
        ""
    ).trim();


/* =========================================================
   BRANCH ID
   Handles normal BranchId + BOM BranchId
   ========================================================= */


function branchIdOf(item) {
    const source = item?.fields || item || {};

    return String(
        source.branchId ??
        source.BranchId ??
        source["\ufeffBranchId"] ??
        ""
    ).trim();
}


/* =========================================================
   IMAGE URL
   Airtable ImageURL is an Attachment / Files field.

   Airtable can return:
   - Array of attachment objects
   - Single attachment object
   - Plain string
   ========================================================= */

function imageUrlOf(value) {

    if (!value) {
        return "";
    }


    /* -----------------------------------------------------
       Plain URL string
       ----------------------------------------------------- */

    if (typeof value === "string") {

        return value.trim();

    }


    /* -----------------------------------------------------
       Airtable attachment array
       ----------------------------------------------------- */

    if (Array.isArray(value)) {

        const first = value[0];

        if (!first) {
            return "";
        }


        if (typeof first === "string") {

            return first.trim();

        }


        if (typeof first === "object") {

            return String(

                first.url ||

                first.thumbnails?.large?.url ||

                first.thumbnails?.full?.url ||

                first.thumbnails?.small?.url ||

                ""

            ).trim();

        }

    }


    /* -----------------------------------------------------
       Airtable attachment object
       ----------------------------------------------------- */

    if (typeof value === "object") {

        return String(

            value.url ||

            value.thumbnails?.large?.url ||

            value.thumbnails?.full?.url ||

            value.thumbnails?.small?.url ||

            ""

        ).trim();

    }


    return "";

}


/* =========================================================
   MONEY
   ========================================================= */

function money(value) {

    const amount =
        Number(value || 0);

    const currency =
        String(
            state.currency || "AED"
        )
            .trim()
            .toUpperCase();

    return `${currency} ${amount.toFixed(2)}`;
}


/* =========================================================
   SESSION
   ========================================================= */

function sessionToken() {

    return String(

        localStorage.getItem(
            SESSION_TOKEN_KEY
        ) || ""

    ).trim();

}


function sessionData() {

    try {

        return JSON.parse(

            localStorage.getItem(
                SESSION_DATA_KEY
            ) || "{}"

        );

    } catch {

        return {};

    }

}


/* =========================================================
   OWNER NAME
   ========================================================= */

function ownerName() {

    const s =
        sessionData();

    return (

        s.ownerName ||

        s.OwnerName ||

        s.Name ||

        s.name ||

        s.userName ||

        s.UserName ||

        "Owner"

    );

}


/* =========================================================
   ROLE
   ========================================================= */

function roleName() {

    const s =
        sessionData();

    return (

        s.role ||

        s.Role ||

        "Owner"

    );

}


/* =========================================================
   API
   ========================================================= */

async function api(
    action,
    payload = {}
) {

    const token =
        sessionToken();


    if (!token) {

        throw new Error(
            "Your session has expired. Please sign in again."
        );

    }


    const response =
        await fetch(

            MENU_WEBHOOK,

            {

                method: "POST",

                headers: {

                    "Content-Type":
                        "application/json"

                },

                body:
                    JSON.stringify({

                        sessionToken:
                            token,

                        action,

                        ...payload

                    })

            }

        );


    let data = {};


    try {

        data =
            await response.json();

    } catch {

        throw new Error(
            "The menu service returned an invalid response."
        );

    }


    if (

        !response.ok ||

        data.success === false

    ) {

        throw new Error(

            data.message ||

            "Menu operation failed."

        );

    }


    return data;

}


/* =========================================================
   PAGE MESSAGE
   ========================================================= */

function showPageMessage(

    message,

    type = "error"

) {

    const el =
        $("pageMessage");


    if (!el) {
        return;
    }


    el.textContent =
        message;


    el.className =
        `page-message ${type}`;


    el.hidden =
        false;


    clearTimeout(
        showPageMessage.timer
    );


    showPageMessage.timer =

        setTimeout(

            () => {

                el.hidden =
                    true;

            },

            5000

        );

}


/* =========================================================
   LOADING
   ========================================================= */

function setLoading(on) {

    const loading =
        $("loadingState");

    if (!loading) {
        return;
    }

    if (on) {

        loading.hidden = false;

        loading.style.display = "flex";

    } else {

        loading.hidden = true;

        loading.style.display = "none";

    }
}


/* =========================================================
   CURRENCY LABELS
   ========================================================= */

function setCurrencyLabels() {

    const currency =
        String(state.currency || "AED")
            .trim().toUpperCase();

    const averagePriceCurrency =
        $("averagePriceCurrency");

    const priceCurrency =
        $("priceCurrency");

    if (averagePriceCurrency) {
        averagePriceCurrency.textContent = currency;
    }

    if (priceCurrency) {
        priceCurrency.textContent = currency;
    }
}


/* =========================================================
   TOPBAR
   ========================================================= */

function setTopbar() {

    const name =
        state.userName ||
        "Owner";

    const role =
        roleName();

    const nameElement =
        $("topbarUserName");

    const roleElement =
        $("topbarUserRole");

    const avatarElement =
        $("topbarUserAvatar");


    if (nameElement) {

        nameElement.textContent =
            name;

    }


    if (roleElement) {

        roleElement.textContent =
            role;

    }


    if (avatarElement) {

        avatarElement.textContent =
            name.charAt(0).toUpperCase();

    }

}


/* =========================================================
   BRANCH NAME
   ========================================================= */

function branchName(id) {

    const branch =

        state.branches.find(

            x =>

                branchIdOf(x) ===
                String(id)

        );


    return (

        branch?.BranchName ||

        branch?.Name ||

        id ||

        "—"

    );

}


/* =========================================================
   POPULATE BRANCHES
   ========================================================= */


/* =========================================================
   POPULATE BRANCHES
   Supports existing dropdowns + multi-branch creation
   ========================================================= */

function populateBranches() {

    const selected = state.currentBranchId;

    const buildOptions = () =>
        `<option value="">Select branch</option>` +
        state.branches.map(branch => {

            const id = branchIdOf(branch);

            const name =
                branch.branchName ||
                branch.BranchName ||
                branch.Name ||
                id;

            return `
                <option value="${esc(id)}">
                    ${esc(name)}
                </option>
            `;

        }).join("");

    const filter = $("branchFilter");
    const modal = $("modalBranch");

    if (filter) {
        filter.innerHTML = buildOptions();
        filter.value = selected;
    }

    if (modal) {
        modal.innerHTML = buildOptions();
    }

    renderMultiBranchOptions();
}


/* =========================================================
   MULTI-BRANCH SELECTION
   ========================================================= */

function renderMultiBranchOptions() {

    const container = $("multiBranchList");

    if (!container) {
        return;
    }

    if (!Array.isArray(state.branches) || !state.branches.length) {

        container.innerHTML = `
            <div class="empty-state">
                <p>No branches are available.</p>
            </div>
        `;

        updateCreateBranchSelection();

        return;
    }

    container.innerHTML = state.branches.map(branch => {

        const id = branchIdOf(branch);

        const name =
            branch.branchName ||
            branch.BranchName ||
            branch.Name ||
            id;

        // Preselect the branch currently shown in the dashboard.
        const checked =
            id &&
            id === String(state.currentBranchId);

        return `
            <label class="branch-option">
                <input
                    type="checkbox"
                    class="create-branch-checkbox"
                    data-branch-id="${esc(id)}"
                    ${checked ? "checked" : ""}
                >
                <span>${esc(name)}</span>
            </label>
        `;

    }).join("");

    updateCreateBranchSelection();
}


/* =========================================================
   GET SELECTED CREATE BRANCHES
   ========================================================= */

function getSelectedCreateBranchIds() {

    return Array.from(
        document.querySelectorAll(
            ".create-branch-checkbox:checked"
        )
    )
        .map(input =>
            String(input.dataset.branchId || "").trim()
        )
        .filter(Boolean);
}


/* =========================================================
   UPDATE BRANCH SELECTION + PRICE OVERRIDES
   ========================================================= */

function updateCreateBranchSelection() {

    const selectedBranchIds =
        getSelectedCreateBranchIds();

    const count = $("selectedBranchCount");
    const pricingField = $("branchPricingField");
    const pricingList = $("branchPricingList");

    if (count) {

        count.textContent =
            `${selectedBranchIds.length} selected`;

    }

    if (!pricingField || !pricingList) {
        return;
    }

    if (!selectedBranchIds.length) {

        pricingField.hidden = true;
        pricingList.innerHTML = "";

        return;
    }

    /*
       Preserve prices already typed by the user
       when the branch selection changes.
    */

    const existingPrices = {};

    pricingList
        .querySelectorAll("[data-branch-price]")
        .forEach(input => {

            existingPrices[input.dataset.branchPrice] =
                input.value;

        });

    pricingField.hidden = false;

    const currency =
        String(state.currency || "AED").trim().toUpperCase();

    pricingList.innerHTML = selectedBranchIds.map(branchId => {

        const existingPrice =
            existingPrices[branchId] ?? "";

        return `
            <div class="branch-price-row">

                <span class="branch-price-name">
                    ${esc(branchName(branchId))}
                </span>

                <div class="branch-price-input">

                    <span>${esc(currency)}</span>

                    <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Default price"
                        value="${esc(existingPrice)}"
                        data-branch-price="${esc(branchId)}"
                        aria-label="Price for ${esc(branchName(branchId))}"
                    >

                </div>

            </div>
        `;

    }).join("");

}


/* =========================================================
   RENDER METRICS
   ========================================================= */

function renderMetrics(
    metrics = {}
) {

    if ($("totalItems")) {

        $("totalItems").textContent =
            metrics.totalItems ?? 0;

    }


    if ($("availableItems")) {

        $("availableItems").textContent =
            metrics.availableItems ?? 0;

    }


    if ($("unavailableItems")) {

        $("unavailableItems").textContent =
            metrics.unavailableItems ?? 0;

    }


    if ($("categories")) {

        $("categories").textContent =
            metrics.categories ?? 0;

    }


    if ($("availabilityRate")) {

        $("availabilityRate").textContent =

            `${metrics.availabilityRate ?? "0.0"}%`;

    }


    if ($("averagePrice")) {

        $("averagePrice").textContent =

            money(
                metrics.averagePrice
            );

    }

}

/* =========================================================
   RENDER SELECTED BRANCH MENU COVERAGE
   ========================================================= */

function renderBranches(branchSummary = []) {

    const el = $("branchSummary");

    if (!el) {
        return;
    }

    // No branch selected
    if (!state.currentBranchId) {
        el.innerHTML = `
            <div class="empty-state">
                <p>Please select a branch to view menu coverage.</p>
            </div>
        `;
        return;
    }

    // Find the currently selected branch
    const selectedBranch = Array.isArray(branchSummary)
        ? branchSummary.find(branch =>
            String(branch.branchId || "").trim() ===
            String(state.currentBranchId).trim()
        )
        : null;

    // No matching branch summary returned by backend
    if (!selectedBranch) {
        el.innerHTML = `
            <div class="empty-state">
                <p>No menu coverage data is available for this branch.</p>
            </div>
        `;
        return;
    }

    const total = Number(selectedBranch.totalItems || 0);

    const available = Number(
        selectedBranch.availableItems || 0
    );

    const unavailable = Number(
        selectedBranch.unavailableItems ??
        (total - available)
    );

    const rate = Number(
        selectedBranch.availability ??
        (total ? (available / total) * 100 : 0)
    );

    const safeRate = Math.min(
        100,
        Math.max(0, rate)
    );

    const selectedName =
        selectedBranch.branchName ||
        branchName(state.currentBranchId);

    el.innerHTML = `
        <div class="branch-summary selected">

            <div class="branch-summary-top">

                <span class="branch-summary-name">
                    ${esc(selectedName)}
                </span>

                <span class="branch-summary-rate">
                    ${safeRate.toFixed(1)}% Available
                </span>

            </div>

            <div class="branch-summary-meta">

                ${total} Total Items
                <span>·</span>
                ${available} Available
                <span>·</span>
                ${unavailable} Unavailable

            </div>

            <div class="progress">
                <span style="width:${safeRate}%"></span>
            </div>

        </div>
    `;
}


/* =========================================================
   RENDER MENU ITEMS
   ========================================================= */

function renderItems() {

    const body =
        $("menuTableBody");


    const empty =
        $("emptyState");


    if (!body || !empty) {
        return;
    }


    const visible =
        state.items;


    const resultText =
        $("menuResultText");


    if (resultText) {

        resultText.textContent =

            `${visible.length} menu item${visible.length === 1
                ? ""
                : "s"
            } · Live branch catalog`;

    }


    if (!visible.length) {

        body.innerHTML =
            "";

        empty.hidden =
            false;

        return;

    }


    empty.hidden =
        true;


    body.innerHTML =

        visible

            .map(item => {

                const id =
                    itemIdOf(item);


                const available =
                    isAvailable(
                        item.Available
                    );


                /* -------------------------------------------------
                   IMPORTANT:
                   ImageURL is Airtable Attachment / Files
                   ------------------------------------------------- */

                const image =
                    imageUrlOf(
                        item.ImageURL
                    );


                let imageHtml;


                if (image) {

                    imageHtml = `

                        <div
                            class="item-image-wrapper"
                        >

                            <img

                                class="item-image"

                                src="${esc(image)}"

                                alt="${esc(
                        item.ItemName ||
                        "Menu item"
                    )}"

                                loading="lazy"

                                onerror="
                                    this.style.display='none';
                                    this.nextElementSibling.hidden=false;
                                "
                            >

                            <div
                                class="
                                    item-image
                                    item-image-placeholder
                                "
                                hidden
                            >
                                ◆
                            </div>

                        </div>

                    `;

                } else {

                    imageHtml = `

                        <div
                            class="
                                item-image
                                item-image-placeholder
                            "
                        >
                            ◆
                        </div>

                    `;

                }


                return `

                    <tr>

                        <td>

                            <div
                                class="item-cell"
                            >

                                ${imageHtml}


                                <div>

                                    <strong>
                                        ${esc(
                    item.ItemName ||
                    "Unnamed item"
                )}
                                    </strong>


                                    <small>
                                        ${esc(
                    item.Description ||
                    "No description added"
                )}
                                    </small>

                                </div>

                            </div>

                        </td>


                        <td>

                            <span
                                class="category-badge"
                            >
                                ${esc(
                    item.Category ||
                    "Uncategorized"
                )}
                            </span>

                        </td>


                        <td>

                            <span
                                class="branch-badge"
                            >
                                ${esc(
                    branchName(
                        branchIdOf(item)
                    )
                )}
                            </span>

                        </td>


                        <td>

                            <strong
                                class="item-price"
                            >
                                ${money(
                    item.Price
                )}
                            </strong>

                        </td>


                        <td>

                            <span
                                class="
                                    status-badge
                                    ${available
                        ? "available"
                        : "unavailable"
                    }
                                "
                            >

                                ${available
                        ? "Available"
                        : "Unavailable"
                    }

                            </span>

                        </td>


                        <td>

                            <div
                                class="row-actions"
                            >

                                <button
                                    type="button"
                                    class="table-action edit"
                                    data-action="edit"
                                    data-id="${esc(id)}"
                                    title="Edit item"
                                >
                                    Edit
                                </button>

                                <button
                                    type="button"
                                    class="table-action toggle"
                                    data-action="toggle"
                                    data-id="${esc(id)}"
                                    title="Toggle availability"
                                >
                                    ${available
                        ? "Disable"
                        : "Enable"
                    }
                                </button>

                                <button
                                    type="button"
                                    class="table-action delete"
                                    data-action="delete"
                                    data-id="${esc(id)}"
                                    title="Delete menu item"
                                >
                                    Delete
                                </button>

                            </div>

                        </td>

                    </tr>

                `;

            })

            .join("");

}


/* =========================================================
   POPULATE CATEGORY
   ========================================================= */


function populateCategorySelect(selected = "") {
    const select = $("category");

    if (!select) return;

    const categories = [
        ...new Set(
            state.items
                .map(item => String(item.Category || "").trim())
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b));

    select.innerHTML =
        `<option value="">Select category</option>` +
        categories.map(category => `
            <option value="${esc(category)}">
                ${esc(category)}
            </option>
        `).join("") +
        `<option value="__new__">+ Add new category</option>`;

    if (selected && categories.includes(selected)) {
        select.value = selected;
    } else {
        select.value = "";
    }
}

/* =========================================================
   LOAD MENU
   ========================================================= */

async function loadMenu() {

    setLoading(true);

    try {

        /* -----------------------------------------------------
           Always obtain branch metadata first. The backend will
           return no catalog items when no branch is selected.
           ----------------------------------------------------- */

        const data =
            await api(
                "list",
                state.currentBranchId
                    ? { branchId: state.currentBranchId }
                    : {}
            );

        state.userName =
            String(
                data.userName ||
                state.userName ||
                ""
            ).trim();

        state.currency =
            String(
                data.currency ||
                state.currency ||
                "AED"
            ).trim().toUpperCase();

        state.branches =
            Array.isArray(data.branches)
                ? data.branches
                : [];

        /* -----------------------------------------------------
           Select the first branch automatically on first load.
           ----------------------------------------------------- */

        if (
            !state.currentBranchId ||
            !state.branches.some(
                branch =>
                    branchIdOf(branch) ===
                    state.currentBranchId
            )
        ) {
            state.currentBranchId =
                state.branches.length
                    ? branchIdOf(state.branches[0])
                    : "";
        }

        populateBranches();
        setTopbar();
        setCurrencyLabels();

        /* -----------------------------------------------------
           If a branch was just selected, fetch its catalog.
           ----------------------------------------------------- */

        if (state.currentBranchId) {

            const branchData =
                await api(
                    "list",
                    { branchId: state.currentBranchId }
                );

            state.userName =
                String(
                    branchData.userName ||
                    state.userName ||
                    ""
                ).trim();

            state.currency =
                String(
                    branchData.currency ||
                    state.currency ||
                    "AED"
                ).trim().toUpperCase();

            state.items =
                Array.isArray(branchData.items)
                    ? branchData.items
                    : [];

            state.metrics =
                branchData.metrics || {};

            populateCategorySelect();

            state.branches =
                Array.isArray(branchData.branches)
                    ? branchData.branches
                    : state.branches;

            setTopbar();
            setCurrencyLabels();
            populateBranches();
            renderMetrics(state.metrics);

            renderBranches(
                Array.isArray(branchData.branchSummary)
                    ? branchData.branchSummary
                    : []
            );

            renderItems();

        } else {

            state.items = [];
            populateCategorySelect();
            state.metrics = {};

            renderMetrics({});
            renderBranches([]);
            renderItems();

        }

    } catch (error) {

        showPageMessage(
            error.message ||
            "Unable to load menu.",
            "error"
        );

        state.items = [];
        renderItems();

    } finally {

        setLoading(false);

    }

}


/* =========================================================
   OPEN ADD / EDIT MODAL
   Create = Multiple branches
   Edit = Existing single branch
   ========================================================= */

function openModal(item = null) {

    state.editing = item;

    const modal = $("menuItemModal");

    if (!modal) {
        return;
    }

    const editBranchField = $("editBranchField");
    const createBranchField = $("createBranchField");
    const branchPricingField = $("branchPricingField");
    const modalBranch = $("modalBranch");

    const isEditing = Boolean(item);

    modal.hidden = false;

    document.body.classList.add("modal-open");

    $("modalError").hidden = true;

    if ($("branchSelectionError")) {
        $("branchSelectionError").hidden = true;
    }

    $("modalTitle").textContent =
        isEditing ? "Edit Menu Item" : "Add Menu Item";

    $("modalEyebrow").textContent =
        isEditing ? "UPDATE MENU ITEM" : "CREATE MENU ITEM";

    $("modalSubtitle").textContent =
        isEditing
            ? "Keep pricing, descriptions and availability accurate for customers."
            : "Create one menu item and assign it to multiple branches.";

    $("saveButtonText").textContent =
        isEditing ? "Save Changes" : "Create Item";

    // Preserve existing edit behaviour.
    if (editBranchField) {
        editBranchField.hidden = !isEditing;
    }

    if (createBranchField) {
        createBranchField.hidden = isEditing;
    }

    if (modalBranch) {
        modalBranch.required = isEditing;
    }

    if (branchPricingField) {
        branchPricingField.hidden = true;
    }

    $("itemId").value =
        isEditing ? itemIdOf(item) : "";

    $("itemName").value =
        item?.ItemName || "";

    populateCategorySelect(
        item?.Category || ""
    );

    $("price").value =
        item?.Price ?? "";

    $("description").value =
        item?.Description || "";

    $("imageURL").value =
        imageUrlOf(item?.ImageURL);

    $("available").checked =
        isEditing ? isAvailable(item.Available) : true;

    if (modalBranch) {

        modalBranch.value =
            isEditing
                ? branchIdOf(item)
                : state.currentBranchId || "";

    }

    // Build fresh multi-branch selection for create mode.
    if (!isEditing) {

        renderMultiBranchOptions();

    } else {

        const pricingList = $("branchPricingList");

        if (pricingList) {
            pricingList.innerHTML = "";
        }

    }

    setTimeout(() => {
        $("itemName")?.focus();
    }, 50);

}


/* =========================================================
   CLOSE MODAL
   ========================================================= */

function closeModal() {

    const modal =
        $("menuItemModal");

    if (modal) {
        modal.hidden = true;
    }

    document.body.classList.remove(
        "modal-open"
    );

    state.editing =
        null;

}


/* =========================================================
   MODAL ERROR
   ========================================================= */

function modalError(
    message
) {

    const el =
        $("modalError");

    if (!el) {
        return;
    }

    el.textContent =
        message;

    el.hidden =
        false;

}


async function saveItem(event) {
    event.preventDefault();

    $("modalError").hidden = true;

    const isEditing = Boolean(state.editing);

    const payload = {
        itemId: $("itemId").value.trim(),
        itemName: $("itemName").value.trim(),
        category: $("category").value.trim(),
        price: $("price").value,
        description: $("description").value.trim(),
        imageURL: $("imageURL").value.trim(),
        available: $("available").checked
    };

    // -----------------------------------------------
    // COMMON VALIDATION
    // -----------------------------------------------

    if (!payload.itemName) {
        return modalError("Menu item name is required.");
    }

    if (!payload.category) {
        return modalError("Category is required.");
    }

    if (
        payload.price === "" ||
        !Number.isFinite(Number(payload.price)) ||
        Number(payload.price) < 0
    ) {
        return modalError("Please enter a valid price.");
    }

    // -----------------------------------------------
    // EDIT MODE: PRESERVE EXISTING SINGLE-BRANCH API
    // -----------------------------------------------

    let action = "create";
    let selectedBranchIds = [];

    if (isEditing) {
        action = "update";

        payload.branchId = $("modalBranch").value.trim();

        if (!payload.branchId) {
            return modalError("Please select a branch.");
        }
    }

    // -----------------------------------------------
    // CREATE MODE: MULTI-BRANCH ASSIGNMENT
    // -----------------------------------------------

    else {
        selectedBranchIds = getSelectedCreateBranchIds();

        const branchError = $("branchSelectionError");

        if (selectedBranchIds.length === 0) {
            if (branchError) {
                branchError.hidden = false;
            }

            return modalError("Please select at least one branch.");
        }

        if (branchError) {
            branchError.hidden = true;
        }

        const branchPrices = {};

        const priceInputs = document.querySelectorAll(
            "[data-branch-price]"
        );

        for (const input of priceInputs) {
            const branchId = String(
                input.dataset.branchPrice || ""
            ).trim();

            const value = String(input.value || "").trim();

            // Empty override means use the default price.
            if (!value) {
                continue;
            }

            const branchPrice = Number(value);

            if (
                !Number.isFinite(branchPrice) ||
                branchPrice < 0
            ) {
                return modalError(
                    `Please enter a valid price for ${branchName(branchId)}.`
                );
            }

            branchPrices[branchId] = branchPrice;
        }

        payload.branchIds = selectedBranchIds;
        payload.branchPrices = branchPrices;
    }

    // -----------------------------------------------
    // SUBMIT REQUEST
    // -----------------------------------------------

    const button = $("saveMenuItemButton");

    if (button) {
        button.disabled = true;
    }

    try {
        const data = await api(action, payload);

        closeModal();

        let successMessage;

        if (!isEditing) {
            const itemName = payload.itemName;
            const branchCount = selectedBranchIds.length;

            successMessage = payload.available
                ? `Excellent! "${itemName}" has been added successfully and is now available across ${branchCount} selected ${branchCount === 1 ? "branch" : "branches"}.`
                : ` "${itemName}" has been added successfully across ${branchCount} selected ${branchCount === 1 ? "branch" : "branches"} and marked as unavailable.`;
        } else {
            successMessage =
                data.message || `"${payload.itemName}" has been updated successfully.`;
        }

        showPageMessage(
            successMessage,
            "success"
        );

        // Refresh the first selected branch after creation.
        if (!isEditing && selectedBranchIds.length) {
            state.currentBranchId = selectedBranchIds[0];
        }

        // Preserve the edited item's branch after update.
        if (isEditing) {
            state.currentBranchId = payload.branchId;
        }

        await loadMenu();

    } catch (error) {
        modalError(
            error.message || "Unable to save menu item."
        );

    } finally {
        if (button) {
            button.disabled = false;
        }
    }
}

/* =========================================================
   FIND ITEM
   ========================================================= */

function findItem(id) {

    return state.items.find(

        item =>

            itemIdOf(item) ===
            String(id)

    );

}


/* =========================================================
   TOGGLE ITEM
   ========================================================= */

async function toggleItem(
    id
) {

    const item =
        findItem(id);


    if (!item) {
        return;
    }


    try {

        const data =

            await api(

                "toggle",

                {

                    branchId:
                        branchIdOf(item),

                    itemId:
                        id

                }

            );


        showPageMessage(

            data.message ||

            "Availability updated.",

            "success"

        );


        await loadMenu();


    } catch (error) {

        showPageMessage(

            error.message ||

            "Unable to update availability."

        );

    }

}


/* =========================================================
   DELETE CONFIRMATION
   ========================================================= */

function askDelete(
    item
) {

    state.confirmAction =

        async () => {

            try {

                const data =

                    await api(

                        "delete",

                        {

                            branchId:
                                branchIdOf(item),

                            itemId:
                                itemIdOf(item)

                        }

                    );


                closeConfirm();


                showPageMessage(

                    data.message ||

                    "Menu item deleted successfully.",

                    "success"

                );


                await loadMenu();


            } catch (error) {

                closeConfirm();


                showPageMessage(

                    error.message ||

                    "Unable to delete menu item."

                );

            }

        };


    $("confirmTitle").textContent =
        "Delete menu item?";


    $("confirmMessage").textContent =

        `“${item.ItemName ||
        "This item"
        }” will be permanently removed from the menu catalog.`;


    $("confirmModal").hidden =
        false;


    document.body.classList.add(
        "modal-open"
    );

}


/* =========================================================
   CLOSE CONFIRM
   ========================================================= */

function closeConfirm() {

    $("confirmModal").hidden =
        true;


    if (
        $("menuItemModal").hidden
    ) {

        document.body.classList.remove(
            "modal-open"
        );

    }


    state.confirmAction =
        null;

}


/* =========================================================
   AI MENU IMPORT - BRANCH LOADING
   Separate endpoint; existing Menu API remains untouched.
   ========================================================= */

const AI_IMPORT_WEBHOOK =
    `${N8N_BASE_URL}/saas-ai-menu-import`;

const AI_APPROVAL_WEBHOOK =
    `${N8N_BASE_URL}/saas-ai-menu-approve`;

const aiImportBranchState = {
    branches: [],
    selectedBranchIds: [],
    loading: false,
    loaded: false
};

async function loadAIImportBranches() {

    const section = $("aiImportBranchesSection");
    const list = $("aiImportBranchList");
    const error = $("aiImportBranchError");

    if (!section || !list) {
        return;
    }

    section.hidden = false;
    list.innerHTML = `
        <div class="ai-import-branch-loading">
            Loading your authorized branches...
        </div>
    `;

    if (error) {
        error.hidden = true;
        error.textContent = "";
    }

    aiImportBranchState.loading = true;
    aiImportBranchState.loaded = false;
    aiImportBranchState.branches = [];
    aiImportBranchState.selectedBranchIds = [];

    try {

        const token = sessionToken();

        if (!token) {
            throw new Error(
                "Your session has expired. Please sign in again."
            );
        }

        const response = await fetch(AI_IMPORT_WEBHOOK, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                sessionToken: token,
                action: "getBranches"
            })
        });

        let data = {};

        try {
            data = await response.json();
        } catch {
            throw new Error(
                "The AI Import service returned an invalid response."
            );
        }

        if (!response.ok || data.success !== true) {
            throw new Error(
                data.message ||
                "Unable to load your authorized branches."
            );
        }

        const branches = Array.isArray(data.branches)
            ? data.branches
            : [];

        if (!branches.length || data.hasBranchAccess !== true) {
            throw new Error(
                "No active branches are available for your account."
            );
        }

        aiImportBranchState.branches = branches;
        aiImportBranchState.loaded = true;

        renderAIImportBranches();

    } catch (err) {

        list.innerHTML = `
        <div class="ai-import-branch-empty">
            Unable to load branches.
        </div>
    `;

        const branchError = $("aiImportBranchError");

        if (branchError) {
            branchError.textContent =
                err.message || "Unable to load branches.";

            branchError.hidden = false;
        }

    } finally {

        aiImportBranchState.loading = false;

    }

}

function renderAIImportBranches() {

    const list = $("aiImportBranchList");

    if (!list) {
        return;
    }

    const branches = aiImportBranchState.branches;

    list.innerHTML = "";

    branches.forEach(branch => {

        const branchId = String(
            branch.branchId || ""
        ).trim();

        const branchName = String(
            branch.branchName || ""
        ).trim();

        if (!branchId || !branchName) {
            return;
        }

        const label = document.createElement("label");

        label.className = "ai-import-branch-item";

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.value = branchId;
        checkbox.checked =
            aiImportBranchState.selectedBranchIds.includes(branchId);

        const name = document.createElement("span");

        name.textContent = branchName;

        label.appendChild(checkbox);
        label.appendChild(name);

        if (checkbox.checked) {
            label.classList.add("selected");
        }

        list.appendChild(label);

    });

    updateAIImportBranchCount();

}

function updateAIImportBranchCount() {

    const count = $("aiImportBranchCount");

    if (count) {
        const total = aiImportBranchState.selectedBranchIds.length;

        count.textContent =
            `${total} selected`;
    }

}

function updateAIImportBranchSelection() {

    const list = $("aiImportBranchList");

    if (!list) {
        return;
    }

    aiImportBranchState.selectedBranchIds = Array.from(
        list.querySelectorAll('input[type="checkbox"]:checked')
    ).map(input => input.value);

    list.querySelectorAll(".ai-import-branch-item")
        .forEach(label => {

            const checkbox = label.querySelector("input");

            label.classList.toggle(
                "selected",
                Boolean(checkbox?.checked)
            );

        });

    updateAIImportBranchCount();

    updateAIImportContinueButton();

    const error = $("aiImportBranchError");

    if (error) {
        error.hidden = true;
        error.textContent = "";
    }

}

/* =========================================================
   AI MENU IMPORT - SOURCE SELECTION
   UI ONLY - NO BACKEND CONNECTION YET
   ========================================================= */

const aiImportState = {
    source: "",
    files: [],
    preview: null,
    submitting: false,
    reviewDecisions: {}
};


function openAIImportModal() {

    const modal = $("aiMenuImportModal");

    if (!modal) return;

    resetAIImportModal();

    modal.hidden = false;
    document.body.classList.add("modal-open");

    // AI IMPORT: Load authorized branches
    loadAIImportBranches();
}


function closeAIImportModal() {

    const modal = $("aiMenuImportModal");

    if (modal) {
        modal.hidden = true;
    }

    if (
        $("menuItemModal")?.hidden &&
        $("confirmModal")?.hidden
    ) {
        document.body.classList.remove("modal-open");
    }
}


function resetAIImportModal() {

    aiImportState.source = "";
    aiImportState.files = [];
    aiImportState.preview = null;
    aiImportState.submitting = false;
    aiImportState.reviewDecisions = {};

    document.querySelectorAll(".ai-source-option")
        .forEach(button => {
            button.classList.remove("selected");
        });

    $("aiImportFileSection").hidden = true;
    $("aiImportWebsiteSection").hidden = true;

    $("aiImportFile").value = "";
    $("aiImportWebsiteURL").value = "";
    $("aiImportFileList").innerHTML = "";

    $("aiImportError").hidden = true;
    $("aiImportError").textContent = "";

    $("aiImportContinueButton").disabled = true;
}

function updateAIImportContinueButton() {

    // At least one authorized branch must be selected
    const hasSelectedBranch =
        aiImportBranchState.loaded &&
        aiImportBranchState.selectedBranchIds.length > 0;

    // Validate the selected import source
    let hasValidSource = false;

    if (aiImportState.source === "website") {

        const url = $("aiImportWebsiteURL").value.trim();

        try {

            const parsed = new URL(url);

            hasValidSource =
                parsed.protocol === "https:";

        } catch {

            hasValidSource = false;

        }

    } else if (aiImportState.source) {

        hasValidSource =
            aiImportState.files.length > 0;

    }

    // Enable only when both conditions are satisfied
    $("aiImportContinueButton").disabled =
        !(hasSelectedBranch && hasValidSource);

}

function renderAIImportFiles() {

    const container = $("aiImportFileList");

    if (!container) return;

    container.innerHTML = aiImportState.files.map(file => `
        <div class="ai-import-file-item">
            <span>📎 ${esc(file.name)}</span>
            <span>${(file.size / 1024 / 1024).toFixed(2)} MB</span>
        </div>
    `).join("");

}


function selectAIImportSource(source) {

    aiImportState.source = source;
    aiImportState.files = [];

    $("aiImportFile").value = "";
    $("aiImportWebsiteURL").value = "";
    $("aiImportFileList").innerHTML = "";

    $("aiImportError").hidden = true;

    document.querySelectorAll(".ai-source-option")
        .forEach(button => {

            button.classList.toggle(
                "selected",
                button.dataset.importSource === source
            );

        });

    const fileSection = $("aiImportFileSection");
    const websiteSection = $("aiImportWebsiteSection");
    const fileInput = $("aiImportFile");
    const fileLabel = $("aiImportFileLabel");

    fileSection.hidden = true;
    websiteSection.hidden = true;

    if (source === "website") {

        websiteSection.hidden = false;

    } else {

        fileSection.hidden = false;

        if (source === "pdf") {

            fileInput.accept = ".pdf";
            fileLabel.textContent = "Select PDF menu";

        } else if (source === "image") {

            fileInput.accept = ".png,.jpg,.jpeg,.webp";
            fileLabel.textContent = "Select menu photos";

        } else if (source === "excel") {

            fileInput.accept = ".xlsx,.xls,.csv";
            fileLabel.textContent = "Select Excel or POS export";

        }

    }

    updateAIImportContinueButton();
}


function handleAIImportFiles(files) {

    const source = aiImportState.source;

    const selectedFiles = Array.from(files || []);

    const allowedExtensions = {

        pdf: [".pdf"],

        image: [".png", ".jpg", ".jpeg", ".webp"],

        excel: [".xlsx", ".xls", ".csv"]

    };

    const allowed = allowedExtensions[source] || [];

    const validFiles = selectedFiles.filter(file => {

        const name = file.name.toLowerCase();

        return allowed.some(extension =>
            name.endsWith(extension)
        );

    });

    if (validFiles.length !== selectedFiles.length) {

        $("aiImportError").textContent =
            "One or more selected files have an unsupported format.";

        $("aiImportError").hidden = false;

        aiImportState.files = [];

        $("aiImportFileList").innerHTML = "";

        $("aiImportContinueButton").disabled = true;

        return;
    }

    if (!validFiles.length) {

        aiImportState.files = [];

        updateAIImportContinueButton();

        return;
    }

    const maxFileSize = 20 * 1024 * 1024;

    const oversized = validFiles.some(file =>
        file.size > maxFileSize
    );

    if (oversized) {

        $("aiImportError").textContent =
            "Each file must be 20 MB or smaller.";

        $("aiImportError").hidden = false;

        aiImportState.files = [];

        $("aiImportFileList").innerHTML = "";

        $("aiImportContinueButton").disabled = true;

        return;
    }

    aiImportState.files = validFiles;

    $("aiImportError").hidden = true;

    renderAIImportFiles();

    updateAIImportContinueButton();
}


/* =========================================================
   AI MENU IMPORT - REVIEW SCREEN RENDERER
   Displays the exact response returned by n8n.
   No Airtable writes or live menu changes.
   ========================================================= */

function renderAIImportReview(data) {

    const summaryEl = $("aiImportReviewSummary");
    const warningsEl = $("aiImportReviewWarnings");
    const itemsEl = $("aiImportReviewItems");
    const errorEl = $("aiImportReviewError");
    const approveButton = $("aiImportApproveButton");

    if (!summaryEl || !itemsEl) {
        throw new Error("AI Import Review modal elements are missing.");
    }

    const review = data?.review || {};
    const summary = review.summary || {};
    const items = Array.isArray(review.items)
        ? review.items
        : [];

    const currency = esc(data.currency || "");

    const formatNumber = value =>
        Number(value || 0).toLocaleString();

    const stats = [
        {
            label: "Total Items",
            value: summary.totalItems
        },
        {
            label: "New Items",
            value: summary.newItems
        },
        {
            label: "Existing Matches",
            value: summary.exactMatches
        },
        {
            label: "Category Conflicts",
            value: summary.categoryConflicts
        },
        {
            label: "Selected Branches",
            value: summary.selectedBranches
        },
        {
            label: "New Branch Placements",
            value: summary.newBranchPlacements
        },
        {
            label: "Existing Placements",
            value: summary.existingBranchPlacements
        },
        {
            label: "Multiple Matches",
            value:
                Number(summary.multipleMasterMatches || 0) +
                Number(summary.multipleBranchMatches || 0)
        }
    ];

    summaryEl.innerHTML = stats.map(stat => `
        <div class="ai-import-review-stat">
            <span>${esc(stat.label)}</span>
            <strong>${formatNumber(stat.value)}</strong>
        </div>
    `).join("");

    // Warnings returned by the n8n workflow
    const warnings = Array.isArray(data.warnings)
        ? data.warnings
        : [];

    if (warningsEl) {

        if (warnings.length) {

            warningsEl.innerHTML = `
                <strong>Items requiring attention</strong>
                <ul>
                    ${warnings.map(warning => `
                        <li>${esc(warning)}</li>
                    `).join("")}
                </ul>
            `;

            warningsEl.hidden = false;

        } else {

            warningsEl.innerHTML = "";
            warningsEl.hidden = true;

        }
    }

    if (errorEl) {
        errorEl.textContent = "";
        errorEl.hidden = true;
    }

    if (!items.length) {

        itemsEl.innerHTML = `
            <div class="ai-import-review-empty">
                No menu items were returned for review.
            </div>
        `;

    } else {

        itemsEl.innerHTML = items.map((item, index) => {

            const itemName = esc(item.itemName || "Unnamed item");
            const category = esc(item.categoryName || "Uncategorized");
            const description = esc(item.description || "");
            const itemDecisionKey = `item::${index}`;

            const itemDecision =
                aiImportState.reviewDecisions[itemDecisionKey]?.decision ||
                "IMPORT";

            // Display AI-extracted variants, when available.
            const variants = Array.isArray(item.variants)
                ? item.variants
                : [];

            const variantsHtml = variants.length
                ? `
        <div class="ai-import-review-detail">
            <span>Variants</span>
            <strong>
                ${variants.map(variant => {
                    if (typeof variant === "string") {
                        return esc(variant);
                    }

                    if (variant && typeof variant === "object") {
                        const name =
                            variant.name ||
                            variant.variantName ||
                            variant.size ||
                            "";

                        const variantPrice =
                            variant.price !== undefined &&
                                variant.price !== null &&
                                variant.price !== ""
                                ? ` — ${currency} ${esc(variant.price)}`
                                : "";

                        return name
                            ? `${esc(name)}${variantPrice}`
                            : esc(JSON.stringify(variant));
                    }

                    return esc(String(variant));
                }).join(", ")}
            </strong>
        </div>
    `
                : "";

            // Display warnings attached to this individual item.
            const itemWarnings = Array.isArray(item.warnings)
                ? item.warnings
                : [];

            const itemWarningsHtml = itemWarnings.length
                ? `
        <div class="ai-import-review-warnings">
            <strong>Item requires attention</strong>
            <ul>
                ${itemWarnings.map(warning => {
                    const message =
                        typeof warning === "string"
                            ? warning
                            : warning?.message ||
                            warning?.reason ||
                            JSON.stringify(warning);

                    return `<li>${esc(message)}</li>`;
                }).join("")}
            </ul>
        </div>
    `
                : "";

            const price =
                item.price === null ||
                    item.price === undefined ||
                    item.price === ""
                    ? "Price not detected"
                    : `${currency} ${esc(item.price)}`;

            const duplicateStatus = item.duplicateStatus || "NEW_ITEM";

            let statusClass = "new";
            let statusLabel = "New Item";

            if (duplicateStatus === "EXACT_MATCH") {
                statusClass = "match";
                statusLabel = "Existing Match";
            } else if (
                duplicateStatus === "NAME_MATCH_CATEGORY_DIFFERENT"
            ) {
                statusClass = "warning";
                statusLabel = "Category Conflict";
            } else if (duplicateStatus === "MULTIPLE_MATCHES") {
                statusClass = "warning";
                statusLabel = "Multiple Matches";
            }

            const matchedItem = item.matchedExistingItem;

            const matchDetails = matchedItem
                ? `
                    <div class="ai-import-review-detail">
                        <span>Existing menu item</span>
                        <strong>
                            ${esc(matchedItem.itemName || "")}
                        </strong>
                    </div>
                    <div class="ai-import-review-detail">
                        <span>Existing category</span>
                        <strong>
                            ${esc(matchedItem.categoryName || "")}
                        </strong>
                    </div>
                    <div class="ai-import-review-detail">
                        <span>Existing default price</span>
                        <strong>
                            ${matchedItem.defaultPrice == null
                    ? "Not set"
                    : `${currency} ${esc(matchedItem.defaultPrice)}`}
                        </strong>
                    </div>
                `
                : "";

            const branchStatuses = item.branchStatus || {};

            const branchDetails = Object.entries(branchStatuses)
                .map(([branchId, branchInfo]) => {

                    const branch = aiImportBranchState.branches.find(
                        entry =>
                            String(entry.branchId || "") ===
                            String(branchId)
                    );

                    const branchName =
                        branch?.branchName || branchId;

                    const status = branchInfo?.status || "UNKNOWN";

                    const existingRecords =
                        Array.isArray(branchInfo?.existingRecords)
                            ? branchInfo.existingRecords
                            : [];

                    let defaultDecision = "RESOLVE_REQUIRED";
                    let options = "";
                    let statusLabel = "Status unavailable";

                    if (status === "NEW_IN_BRANCH") {

                        defaultDecision = "ADD";

                        statusLabel = "New placement";

                        options = `
                <option value="ADD">Add to branch</option>
                <option value="SKIP">Skip this branch</option>
            `;

                    } else if (status === "EXISTS_IN_BRANCH") {

                        defaultDecision = "KEEP_EXISTING";

                        statusLabel = "Already exists";

                        options = `
    <option value="KEEP_EXISTING">
        Keep Existing — No Changes
    </option>
    <option value="UPDATE_EXISTING">
        Update Existing Placement
    </option>
    <option value="SKIP">
        Skip this branch
    </option>
`;

                    } else if (status === "MULTIPLE_EXISTING_RECORDS") {

                        statusLabel = "Multiple existing records";

                    }

                    const decisionKey =
                        `${index}::${branchId}`;

                    const savedDecision =
                        aiImportState.reviewDecisions[decisionKey] || {};

                    const selectedDecision =
                        savedDecision.decision || defaultDecision;

                    if (options) {
                        options = options.replace(
                            `value="${selectedDecision}"`,
                            `value="${selectedDecision}" selected`
                        );
                    }

                    const existingPrice =
                        existingRecords.length
                            ? existingRecords[0].price
                            : null;

                    const proposedPrice =
                        savedDecision.price !== undefined
                            ? savedDecision.price
                            : item.price ?? "";

                    const canEditPrice =
                        selectedDecision === "ADD" ||
                        selectedDecision === "UPDATE_EXISTING";

                    return `
            <div class="ai-import-review-detail">

                <span>${esc(branchName)}</span>

                <strong>${esc(statusLabel)}</strong>

                ${status !== "MULTIPLE_EXISTING_RECORDS" ? `
                    <label>
                        Import decision
                        <select
                            class="ai-import-placement-decision"
                            data-ai-placement-decision
                            data-review-index="${index}"
                            data-branch-id="${esc(branchId)}">

                            ${options}
                        </select>
                    </label>
                ` : `
                    <p>
                        Manual resolution required before approval.
                    </p>
                `}

                ${existingPrice !== null ? `
                    <div>
                        Existing price:
                        <strong>${currency} ${esc(existingPrice)}</strong>
                    </div>
                ` : ""}

                <label>
                    ${selectedDecision === "UPDATE_EXISTING"
                            ? "Updated branch price"
                            : "Proposed branch price"}

                    <input
                        type="number"
                        class="ai-import-placement-price"
                        data-ai-placement-price
                        data-review-index="${index}"
                        data-branch-id="${esc(branchId)}"
                        min="0"
                        step="0.01"
                        value="${esc(proposedPrice)}"
                        ${canEditPrice ? "" : "disabled"}>
                </label>

            </div>
        `;

                }).join("");

            return `
                <article class="ai-import-review-item"
                         data-review-index="${index}">

                    
<div class="ai-import-review-item-header">

    <div>
        <strong>${itemName}</strong>
        <span>${category}</span>
    </div>

    <span class="ai-import-review-status ${statusClass}">
        ${statusLabel}
    </span>

</div>

<div class="ai-import-review-detail">
    <label>
        Import decision

        <select
            data-ai-item-decision
            data-review-index="${index}">

            <option value="IMPORT"
                ${itemDecision === "IMPORT" ? "selected" : ""}>
                Import this item
            </option>

            <option value="SKIP"
                ${itemDecision === "SKIP" ? "selected" : ""}>
                Skip this item
            </option>

        </select>
    </label>
</div>


                    <div class="ai-import-review-item-details">

                        <div class="ai-import-review-detail">
                            <span>Extracted price</span>
                            <strong>${price}</strong>
                        </div>

                        ${description ? `
    <div class="ai-import-review-detail">
        <span>Description</span>
        <strong>${description}</strong>
    </div>
` : ""}

${variantsHtml}

${matchDetails}

${itemWarningsHtml}

                    </div>

                    ${branchDetails ? `
                        <div class="ai-import-review-branch-details">
                            <span class="section-eyebrow">
                                BRANCH PLACEMENTS
                            </span>
                            ${branchDetails}
                        </div>
                    ` : ""}

                </article>
            `;

        }).join("");

        // Keep review decisions updated and recalculate approval eligibility.
        itemsEl.onchange = event => {

            const target = event.target;

            if (
                !target.matches(
                    "[data-ai-item-decision], [data-ai-placement-decision], [data-ai-placement-price]"
                )
            ) {
                return;
            }

            const reviewIndex = target.dataset.reviewIndex;

            // Overall item Import / Skip decision.
            if (target.matches("[data-ai-item-decision]")) {

                const itemDecisionKey = `item::${reviewIndex}`;

                aiImportState.reviewDecisions[itemDecisionKey] = {
                    decision: target.value
                };

            } else {

                const branchId = target.dataset.branchId;

                if (
                    reviewIndex === undefined ||
                    !branchId
                ) {
                    return;
                }

                const decisionKey = `${reviewIndex}::${branchId}`;

                const current =
                    aiImportState.reviewDecisions[decisionKey] || {};

                if (target.matches("[data-ai-placement-decision]")) {

                    current.decision = target.value;

                    aiImportState.reviewDecisions[decisionKey] = current;

                } else {

                    current.price = target.value;

                    aiImportState.reviewDecisions[decisionKey] = current;

                }

            }

            // Re-render validation and approval eligibility.
            renderAIImportReview(
                aiImportState.preview || data
            );

        };

    }


    // Validate the AI Import review before approval.
    const reviewValidation = {
        valid: true,
        errors: []
    };

    items.forEach((item, index) => {

        const itemDecisionKey = `item::${index}`;

        const itemDecision =
            aiImportState.reviewDecisions[itemDecisionKey]?.decision ||
            "IMPORT";

        // Skipped items do not require further validation.
        if (itemDecision === "SKIP") {
            return;
        }

        if (!String(item.itemName || "").trim()) {
            reviewValidation.errors.push(
                `Item ${index + 1}: Item name is missing.`
            );
        }

        if (!String(item.categoryName || "").trim()) {
            reviewValidation.errors.push(
                `Item ${index + 1}: Category is missing.`
            );
        }

        const branchStatuses = item.branchStatus || {};

        // A price is required only when at least one branch
        // will receive a new or updated placement.
        const requiresPrice = Object.entries(branchStatuses).some(
            ([branchId, branchInfo]) => {

                const decisionKey = `${index}::${branchId}`;

                const decision =
                    aiImportState.reviewDecisions[decisionKey]?.decision ||
                    (
                        branchInfo?.status === "NEW_IN_BRANCH"
                            ? "ADD"
                            : branchInfo?.status === "EXISTS_IN_BRANCH"
                                ? "KEEP_EXISTING"
                                : "RESOLVE_REQUIRED"
                    );

                return (
                    decision === "ADD" ||
                    decision === "UPDATE_EXISTING"
                );
            }
        );

        if (
            requiresPrice &&
            (
                item.price === null ||
                item.price === undefined ||
                item.price === "" ||
                !Number.isFinite(Number(item.price)) ||
                Number(item.price) < 0
            )
        ) {
            reviewValidation.errors.push(
                `Item ${index + 1}: A valid price is required.`
            );
        }

        Object.entries(branchStatuses).forEach(([branchId, branchInfo]) => {

            const decisionKey = `${index}::${branchId}`;

            const decision =
                aiImportState.reviewDecisions[decisionKey]?.decision ||
                (
                    branchInfo?.status === "NEW_IN_BRANCH"
                        ? "ADD"
                        : branchInfo?.status === "EXISTS_IN_BRANCH"
                            ? "KEEP_EXISTING"
                            : "RESOLVE_REQUIRED"
                );

            if (branchInfo?.status === "MULTIPLE_EXISTING_RECORDS") {
                reviewValidation.errors.push(
                    `Item ${index + 1}: Multiple existing records require manual resolution.`
                );
                return;
            }

            const allowedDecisions =
                branchInfo?.status === "NEW_IN_BRANCH"
                    ? ["ADD", "SKIP"]
                    : branchInfo?.status === "EXISTS_IN_BRANCH"
                        ? ["KEEP_EXISTING", "UPDATE_EXISTING", "SKIP"]
                        : [];

            if (!allowedDecisions.includes(decision)) {
                reviewValidation.errors.push(
                    `Item ${index + 1}: Branch ${branchId} requires manual resolution.`
                );
                return;
            }

            if (
                decision === "ADD" ||
                decision === "UPDATE_EXISTING"
            ) {

                const savedPrice =
                    aiImportState.reviewDecisions[decisionKey]?.price;

                const price =
                    savedPrice !== undefined
                        ? savedPrice
                        : item.price;

                if (
                    price === "" ||
                    price === null ||
                    price === undefined ||
                    !Number.isFinite(Number(price)) ||
                    Number(price) < 0
                ) {
                    reviewValidation.errors.push(
                        `Item ${index + 1}: Invalid price for branch ${branchId}.`
                    );
                }
            }

        });

    });

    reviewValidation.valid =
        reviewValidation.errors.length === 0;

    // Enable approval only when both server and client validation pass.
    const canApprove =
        data?.canApprove === true &&
        Boolean(data?.importJobId) &&
        items.length > 0 &&
        reviewValidation.valid &&
        Boolean(sessionToken()) &&
        !aiImportState.submitting;

    if (approveButton) {
        approveButton.disabled = !canApprove;

        approveButton.title = canApprove
            ? "Approve the reviewed menu import."
            : reviewValidation.errors.length
                ? reviewValidation.errors.join("\n")
                : "This import is not currently eligible for approval.";
    }


}

async function approveAIImport() {

    const button = $("aiImportApproveButton");
    const error = $("aiImportReviewError");

    if (aiImportState.submitting) return;

    const preview = aiImportState.preview;

    if (!preview?.importJobId) {
        if (error) {
            error.textContent = "Import job information is missing. Please start the import again.";
            error.hidden = false;
        }
        return;
    }

    if (!sessionToken()) {
        if (error) {
            error.textContent = "Your session has expired. Please sign in again.";
            error.hidden = false;
        }
        return;
    }

    const reviewDecisions = aiImportState.reviewDecisions || {};

    aiImportState.submitting = true;

    if (button) {
        button.disabled = true;
        button.textContent = "Approving Import...";
    }

    if (error) {
        error.hidden = true;
        error.textContent = "";
    }

    try {

        const response = await fetch(AI_APPROVAL_WEBHOOK, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                sessionToken: sessionToken(),
                importJobId: preview.importJobId,
                reviewDecisions
            })
        });

        let data = {};

        try {
            data = await response.json();
        } catch {
            throw new Error("The approval service returned an invalid response.");
        }

        if (!response.ok || data.success !== true ||
            data.code !== "AI_MENU_IMPORT_APPROVED") {
            throw new Error(
                data.message || "Unable to approve the menu import."
            );
        }

        closeAIImportReviewModal();

        aiImportState.preview = null;
        aiImportState.reviewDecisions = {};

        showPageMessage(
            `Menu import approved. ${Number(data.summary?.added || 0)} added, ${Number(data.summary?.updated || 0)} updated, ${Number(data.summary?.kept || 0)} kept, and ${Number(data.summary?.skipped || 0)} skipped.`,
            "success"
        );

        // Refresh the existing menu using its existing loader.
        await loadMenu();

    } catch (err) {

        if (error) {
            error.textContent =
                err.message || "Unable to approve the menu import.";
            error.hidden = false;
        }

    } finally {

        aiImportState.submitting = false;

        if (button) {
            button.textContent = "Approve Import →";
        }

        const errorEl = $("aiImportReviewError");

        // Preserve any approval error before refreshing the review.
        const approvalErrorMessage =
            errorEl && !errorEl.hidden
                ? errorEl.textContent
                : "";

        if (
            typeof renderAIImportReview === "function" &&
            aiImportState.preview
        ) {
            renderAIImportReview(aiImportState.preview);
        }

        // Restore the error after the review has been refreshed.
        if (approvalErrorMessage && errorEl) {
            errorEl.textContent = approvalErrorMessage;
            errorEl.hidden = false;
        }
    }
}

function openAIImportReviewModal(data) {

    const modal = $("aiImportReviewModal");

    if (!modal) {
        throw new Error("AI Import Review modal was not found.");
    }

    renderAIImportReview(data);

    modal.hidden = false;
    document.body.classList.add("modal-open");

}


function closeAIImportReviewModal() {

    const modal = $("aiImportReviewModal");

    if (modal) {
        modal.hidden = true;
    }

    if (
        $("menuItemModal")?.hidden &&
        $("confirmModal")?.hidden &&
        $("aiMenuImportModal")?.hidden
    ) {
        document.body.classList.remove("modal-open");
    }

}

/* =========================================================
   AI MENU IMPORT - SUBMIT EXTRACTION REQUEST
   Uses its own endpoint and multipart FormData.
   Does not modify the live Menu records.
   ========================================================= */

async function startAIImport() {

    const button = $("aiImportContinueButton");
    const error = $("aiImportError");

    if (aiImportState.submitting) {
        return;
    }

    if (!sessionToken()) {
        if (error) {
            error.textContent =
                "Your session has expired. Please sign in again.";
            error.hidden = false;
        }
        return;
    }

    if (!aiImportBranchState.loaded ||
        aiImportBranchState.selectedBranchIds.length === 0) {
        if (error) {
            error.textContent =
                "Please select at least one authorized branch.";
            error.hidden = false;
        }
        return;
    }

    const formData = new FormData();

    formData.append("sessionToken", sessionToken());
    formData.append("action", "startImport");
    formData.append("source", aiImportState.source);

    formData.append(
        "branchIds",
        JSON.stringify(aiImportBranchState.selectedBranchIds)
    );

    if (aiImportState.source === "website") {

        const websiteUrl =
            $("aiImportWebsiteURL").value.trim();

        if (!websiteUrl) {
            if (error) {
                error.textContent =
                    "Please enter a website URL.";
                error.hidden = false;
            }
            return;
        }

        formData.append("websiteUrl", websiteUrl);

    } else {

        if (!aiImportState.files.length) {
            if (error) {
                error.textContent =
                    "Please select at least one file.";
                error.hidden = false;
            }
            return;
        }

        aiImportState.files.forEach((file, index) => {
            formData.append(
                `upload_${index + 1}`,
                file,
                file.name
            );
        });
    }

    aiImportState.submitting = true;

    if (button) {
        button.disabled = true;
        button.textContent = "Analyzing Menu...";
    }

    if (error) {
        error.hidden = true;
        error.textContent = "";
    }

    try {

        const response = await fetch(
            AI_IMPORT_WEBHOOK,
            {
                method: "POST",
                body: formData
            }
        );

        let data = {};

        try {
            data = await response.json();
        } catch {
            throw new Error(
                "The AI Import service returned an invalid response."
            );
        }

        if (!response.ok || data.success !== true) {
            throw new Error(
                data.message ||
                "AI menu extraction failed."
            );
        }

        if (data.code !== "AI_MENU_IMPORT_REVIEW_READY") {
            throw new Error(
                data.message ||
                "The AI service did not return a valid menu review."
            );
        }

        // Keep the complete review response in memory.
        aiImportState.preview = data;

        const totalItems =
            Number(data.review?.summary?.totalItems || 0);

        // Close the upload modal and display the review modal.
        closeAIImportModal();

        openAIImportReviewModal(data);

        showPageMessage(
            `AI analysis completed. ${totalItems} menu items are ready for review. Your live menu has not been changed.`,
            "success"
        );

    } catch (err) {

        if (error) {
            error.textContent =
                err.message || "Unable to process the menu import.";
            error.hidden = false;
        }

    } finally {

        aiImportState.submitting = false;

        if (button) {
            button.textContent = "Continue";
        }

        updateAIImportContinueButton();
    }
}

/* =========================================================
   SETUP
   ========================================================= */

function setup() {

    setTopbar();


    $("category")?.addEventListener("change", event => {
        if (event.target.value !== "__new__") return;

        const category = prompt("Enter the new category name:");

        if (category && category.trim()) {
            const newCategory = category.trim();

            const option = document.createElement("option");
            option.value = newCategory;
            option.textContent = newCategory;

            event.target.insertBefore(option, event.target.lastElementChild);
            event.target.value = newCategory;
        } else {
            event.target.value = "";
        }
    });



    /* -----------------------------------------------------
       ADD MENU ITEM
       ----------------------------------------------------- */

    $("addMenuItemButton")
        ?.addEventListener(

            "click",

            () =>
                openModal()

        );


    /* -----------------------------------------------------
       AI MENU IMPORT
       ----------------------------------------------------- */

    $("aiMenuImportButton")
        ?.addEventListener("click", openAIImportModal);


    document.querySelectorAll(".ai-source-option")
        .forEach(button => {

            button.addEventListener("click", () => {

                selectAIImportSource(
                    button.dataset.importSource
                );

            });

        });


    $("aiImportChooseFileButton")
        ?.addEventListener("click", () => {

            $("aiImportFile")?.click();

        });


    $("aiImportFile")
        ?.addEventListener("change", event => {

            handleAIImportFiles(event.target.files);

        });


    $("aiImportWebsiteURL")
        ?.addEventListener("input", updateAIImportContinueButton);

    /* -----------------------------------------------------
   AI IMPORT - BRANCH SELECTION CONTROLS
   ----------------------------------------------------- */

    // Individual branch selection
    $("aiImportBranchList")
        ?.addEventListener("change", event => {

            if (
                event.target.matches('input[type="checkbox"]')
            ) {
                updateAIImportBranchSelection();
            }

        });


    // Select all AI Import branches
    $("aiImportSelectAllBranchesButton")
        ?.addEventListener("click", () => {

            $("aiImportBranchList")
                ?.querySelectorAll('input[type="checkbox"]')
                .forEach(input => {
                    input.checked = true;
                });

            updateAIImportBranchSelection();

        });


    // Clear AI Import branch selection
    $("aiImportClearBranchesButton")
        ?.addEventListener("click", () => {

            $("aiImportBranchList")
                ?.querySelectorAll('input[type="checkbox"]')
                .forEach(input => {
                    input.checked = false;
                });

            updateAIImportBranchSelection();

        });


    $("aiImportCloseButton")
        ?.addEventListener("click", closeAIImportModal);


    $("aiImportCancelButton")
        ?.addEventListener("click", closeAIImportModal);


    $("aiMenuImportModal")
        ?.addEventListener("click", event => {

            if (event.target === $("aiMenuImportModal")) {
                closeAIImportModal();
            }

        });


    $("aiImportContinueButton")
        ?.addEventListener("click", startAIImport);

    /* -----------------------------------------------------
   AI MENU IMPORT REVIEW MODAL CONTROLS
   ----------------------------------------------------- */

    $("aiImportReviewCloseButton")
        ?.addEventListener("click", closeAIImportReviewModal);

    $("aiImportReviewCancelButton")
        ?.addEventListener("click", closeAIImportReviewModal);

    $("aiImportReviewModal")
        ?.addEventListener("click", event => {

            if (event.target === $("aiImportReviewModal")) {
                closeAIImportReviewModal();
            }

        });

    $("aiImportApproveButton")
        ?.addEventListener("click", approveAIImport);

    /* -----------------------------------------------------
   MULTI-BRANCH SELECTION CONTROLS
   ----------------------------------------------------- */

    // Individual branch checkbox selection
    $("multiBranchList")
        ?.addEventListener("change", event => {

            if (
                event.target.matches(".create-branch-checkbox")
            ) {

                updateCreateBranchSelection();

                if ($("branchSelectionError")) {
                    $("branchSelectionError").hidden = true;
                }

            }

        });


    // Select all branches
    $("selectAllBranchesButton")
        ?.addEventListener("click", () => {

            document
                .querySelectorAll(".create-branch-checkbox")
                .forEach(input => {
                    input.checked = true;
                });

            updateCreateBranchSelection();

            if ($("branchSelectionError")) {
                $("branchSelectionError").hidden = true;
            }

        });


    // Clear all branches
    $("clearAllBranchesButton")
        ?.addEventListener("click", () => {

            document
                .querySelectorAll(".create-branch-checkbox")
                .forEach(input => {
                    input.checked = false;
                });

            updateCreateBranchSelection();

        });


    /* -----------------------------------------------------
       EMPTY STATE ADD BUTTON
       ----------------------------------------------------- */

    $("emptyAddButton")
        ?.addEventListener(

            "click",

            () =>
                openModal()

        );


    /* -----------------------------------------------------
       REFRESH
       ----------------------------------------------------- */

    $("refreshButton")
        ?.addEventListener(

            "click",

            loadMenu

        );


    /* -----------------------------------------------------
       BRANCH FILTER
       ----------------------------------------------------- */

    $("branchFilter")
        ?.addEventListener(

            "change",

            event => {

                state.currentBranchId =
                    event.target.value;


                loadMenu();

            }

        );


    /* -----------------------------------------------------
       CLOSE EDIT MODAL
       ----------------------------------------------------- */

    $("modalCloseButton")
        ?.addEventListener(

            "click",

            closeModal

        );


    $("cancelModalButton")
        ?.addEventListener(

            "click",

            closeModal

        );


    /* -----------------------------------------------------
       SAVE FORM
       ----------------------------------------------------- */

    $("menuItemForm")
        ?.addEventListener(

            "submit",

            saveItem

        );


    /* -----------------------------------------------------
       TABLE ACTIONS
       ----------------------------------------------------- */

    $("menuTableBody")
        ?.addEventListener(

            "click",

            event => {

                const button =

                    event.target.closest(

                        "button[data-action]"

                    );


                if (!button) {
                    return;
                }


                const item =

                    findItem(
                        button.dataset.id
                    );


                if (!item) {
                    return;
                }


                const action =
                    button.dataset.action;


                if (
                    action ===
                    "edit"
                ) {

                    openModal(item);

                }


                if (
                    action ===
                    "toggle"
                ) {

                    toggleItem(
                        button.dataset.id
                    );

                }


                if (
                    action ===
                    "delete"
                ) {

                    askDelete(item);

                }

            }

        );


    /* -----------------------------------------------------
       CONFIRM DELETE
       ----------------------------------------------------- */

    $("confirmCancelButton")
        ?.addEventListener(

            "click",

            closeConfirm

        );


    $("confirmOkButton")
        ?.addEventListener(

            "click",

            () => {

                if (
                    state.confirmAction
                ) {

                    state.confirmAction();

                }

            }

        );


    /* -----------------------------------------------------
       MOBILE MENU
       ----------------------------------------------------- */

    $("mobileMenuButton")
        ?.addEventListener(

            "click",

            () => {

                $("sidebar")
                    ?.classList
                    .toggle("open");

            }

        );


    /* -----------------------------------------------------
       LOGOUT
       ----------------------------------------------------- */

    $("logoutBtn")
        ?.addEventListener(

            "click",

            () => {

                localStorage.removeItem(
                    SESSION_TOKEN_KEY
                );


                localStorage.removeItem(
                    SESSION_DATA_KEY
                );


                localStorage.removeItem(
                    "qro_validated_session"
                );


                location.href =
                    "../../login/login.html";

            }

        );


    /* -----------------------------------------------------
       MODAL BACKDROP CLICK
       ----------------------------------------------------- */

    [
        $("menuItemModal"),
        $("confirmModal")

    ].forEach(

        modal => {

            if (!modal) {
                return;
            }


            modal.addEventListener(

                "click",

                event => {

                    if (
                        event.target ===
                        modal
                    ) {

                        if (
                            modal.id ===
                            "menuItemModal"
                        ) {

                            closeModal();

                        }


                        if (
                            modal.id ===
                            "confirmModal"
                        ) {

                            closeConfirm();

                        }

                    }

                }

            );

        }

    );


    /* -----------------------------------------------------
       ESCAPE KEY
       ----------------------------------------------------- */

    document.addEventListener(

        "keydown",

        event => {

            if (
                event.key !==
                "Escape"
            ) {

                return;

            }


            const editModal =
                $("menuItemModal");


            const confirmModal =
                $("confirmModal");


            if (
                editModal &&
                !editModal.hidden
            ) {

                closeModal();

            }


            if (
                confirmModal &&
                !confirmModal.hidden
            ) {

                closeConfirm();

            }

        }

    );


    /* -----------------------------------------------------
       INITIAL LOAD
       ----------------------------------------------------- */

    loadMenu();

}


/* =========================================================
   DOM READY
   ========================================================= */

document.addEventListener(

    "DOMContentLoaded",

    setup

);