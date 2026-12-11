/**
 * Fridge Feed — Milestone 1 (MVP)
 *
 * Key Architecture Pattern: State -> Save -> Render
 * 1. Keep all app data in a single JavaScript array (`items`).
 * 2. Whenever a user adds, edits, or removes an item, update `items`.
 * 3. Save `items` to `localStorage` and call `render()` to redraw the UI.
 */

const STORAGE_KEY = "fridgeFeed_milestone1_items";

// Category Emoji Map for visual clarity
const CATEGORY_ICONS = {
  Produce: "🥦",
  Dairy: "🥛",
  Eggs: "🥚",
  Meat: "🥩",
  Leftovers: "🥡",
  Drinks: "🧃",
  Condiments: "🫙",
  Other: "📦",
};

// ============================================================================
// 1. State & LocalStorage Helpers
// ============================================================================

/**
 * Helper to generate a YYYY-MM-DD date string offset by `daysOffset` from today.
 * Used for default form dates and starter items.
 */
function getDateOffsetString(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Load items from localStorage, or seed with 3 starter items on very first visit
 * so the user can immediately see how Fresh, Use Soon, and Expired badges look.
 */
function loadItems() {
  const savedJson = localStorage.getItem(STORAGE_KEY);
  if (savedJson) {
    try {
      return JSON.parse(savedJson);
    } catch (err) {
      console.error("Failed to parse saved items, starting fresh.", err);
    }
  }

  // Starter items for first-time launch
  const starterItems = [
    {
      id: "item-1",
      name: "Baby Spinach",
      category: "Produce",
      quantity: "1 bag",
      expiryDate: getDateOffsetString(1), // Expires tomorrow -> "Use Soon"
    },
    {
      id: "item-2",
      name: "Greek Yogurt",
      category: "Dairy",
      quantity: "1 tub",
      expiryDate: getDateOffsetString(6), // Expires in 6 days -> "Fresh"
    },
    {
      id: "item-3",
      name: "Leftover Pad Thai",
      category: "Leftovers",
      quantity: "1 box",
      expiryDate: getDateOffsetString(-1), // Expired yesterday -> "Expired"
    },
  ];

  saveItems(starterItems);
  return starterItems;
}

function saveItems(itemsArray) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(itemsArray));
}

// Application state
let items = loadItems();

// ============================================================================
// 2. Expiration Date Math
// ============================================================================

/**
 * Given a "YYYY-MM-DD" string, calculate how many calendar days remain from today
 * and return a status object used for styling and badge text.
 */
function getExpirationInfo(expiryDateStr) {
  // Parse Today at midnight local time
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Parse Target Date at midnight local time (splitting avoids UTC timezone shifts)
  const [year, month, day] = expiryDateStr.split("-").map(Number);
  const expiryMidnight = new Date(year, month - 1, day);

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysLeft = Math.round((expiryMidnight - todayMidnight) / msPerDay);

  if (daysLeft < 0) {
    const daysAgo = Math.abs(daysLeft);
    return {
      daysLeft,
      statusKey: "expired",
      label: daysAgo === 1 ? "Expired 1 day ago" : `Expired ${daysAgo} days ago`,
    };
  }

  if (daysLeft === 0) {
    return {
      daysLeft,
      statusKey: "soon",
      label: "Expires today!",
    };
  }

  if (daysLeft <= 3) {
    return {
      daysLeft,
      statusKey: "soon",
      label: daysLeft === 1 ? "Use soon (1 day left)" : `Use soon (${daysLeft} days left)`,
    };
  }

  return {
    daysLeft,
    statusKey: "fresh",
    label: `Fresh (${daysLeft} days left)`,
  };
}

// ============================================================================
// 3. DOM Elements & Rendering
// ============================================================================

const itemForm = document.getElementById("item-form");
const itemIdInput = document.getElementById("item-id");
const itemNameInput = document.getElementById("item-name");
const itemCategoryInput = document.getElementById("item-category");
const itemQuantityInput = document.getElementById("item-quantity");
const itemExpiryInput = document.getElementById("item-expiry");
const formHeading = document.getElementById("form-heading");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const inventoryListEl = document.getElementById("inventory-list");
const headerSummaryEl = document.getElementById("header-summary");

/**
 * Escape HTML characters so user input cannot inject unintended HTML tags.
 */
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Render both the header summary pills and the sorted inventory list.
 */
function render() {
  // 1. Sort a copy of items by soonest expiration date first
  const sortedItems = [...items].sort((a, b) =>
    a.expiryDate.localeCompare(b.expiryDate)
  );

  // 2. Count status totals for the header summary
  let freshCount = 0;
  let soonCount = 0;
  let expiredCount = 0;

  sortedItems.forEach((item) => {
    const { statusKey } = getExpirationInfo(item.expiryDate);
    if (statusKey === "fresh") freshCount++;
    else if (statusKey === "soon") soonCount++;
    else expiredCount++;
  });

  headerSummaryEl.innerHTML = `
    <span class="summary-pill">Total: ${items.length}</span>
    <span class="summary-pill badge-soon">Use Soon: ${soonCount}</span>
    <span class="summary-pill badge-expired">Expired: ${expiredCount}</span>
    <span class="summary-pill badge-fresh">Fresh: ${freshCount}</span>
  `;

  // 3. Render Empty State if no items exist
  if (sortedItems.length === 0) {
    inventoryListEl.innerHTML = `
      <div class="empty-state">
        <p>Your fridge is currently empty! Use the form above to add your first item.</p>
      </div>
    `;
    return;
  }

  // 4. Render each inventory item card
  inventoryListEl.innerHTML = sortedItems
    .map((item) => {
      const info = getExpirationInfo(item.expiryDate);
      const icon = CATEGORY_ICONS[item.category] || "📦";

      return `
        <article class="inventory-item status-${info.statusKey}" data-id="${escapeHtml(item.id)}">
          <div class="item-main">
            <div class="item-title-row">
              <span class="item-name">${escapeHtml(item.name)}</span>
              <span class="item-category-tag">${icon} ${escapeHtml(item.category)}</span>
            </div>
            <div class="item-meta">
              Qty: <strong>${escapeHtml(item.quantity)}</strong> &bull; Exp: ${escapeHtml(item.expiryDate)}
            </div>
          </div>

          <div class="item-right">
            <span class="expiry-badge badge-${info.statusKey}">
              ${escapeHtml(info.label)}
            </span>
            <div class="item-actions">
              <button type="button" class="btn btn-secondary" data-action="edit" data-id="${escapeHtml(item.id)}">
                Edit
              </button>
              <button type="button" class="btn btn-danger" data-action="delete" data-id="${escapeHtml(item.id)}">
                Remove
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

// ============================================================================
// 4. Form & Button Event Listeners
// ============================================================================

function resetForm() {
  itemForm.reset();
  itemIdInput.value = "";
  itemQuantityInput.value = "1";
  itemExpiryInput.value = getDateOffsetString(5); // Default to 5 days from today
  formHeading.textContent = "Add Fridge Item";
  submitBtn.textContent = "+ Add to Fridge";
  cancelEditBtn.classList.add("hidden");
}

// Handle Form Submit (both Create and Update)
itemForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const existingId = itemIdInput.value.trim();
  const name = itemNameInput.value.trim();
  const category = itemCategoryInput.value;
  const quantity = itemQuantityInput.value.trim();
  const expiryDate = itemExpiryInput.value;

  if (!name || !quantity || !expiryDate) return;

  if (existingId) {
    // Editing an existing item
    items = items.map((item) =>
      item.id === existingId
        ? { ...item, name, category, quantity, expiryDate }
        : item
    );
  } else {
    // Adding a brand new item
    const newItem = {
      id: "item-" + Date.now(),
      name,
      category,
      quantity,
      expiryDate,
    };
    items.push(newItem);
  }

  saveItems(items);
  resetForm();
  render();
});

// Cancel Edit button
cancelEditBtn.addEventListener("click", () => {
  resetForm();
});

// Event Delegation: Listen for clicks on Edit or Remove buttons inside inventoryListEl
inventoryListEl.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;

  if (action === "delete") {
    items = items.filter((item) => item.id !== id);
    // If we were editing the item that just got deleted, reset the form
    if (itemIdInput.value === id) {
      resetForm();
    }
    saveItems(items);
    render();
  } else if (action === "edit") {
    const targetItem = items.find((item) => item.id === id);
    if (!targetItem) return;

    // Populate the form with the selected item's values
    itemIdInput.value = targetItem.id;
    itemNameInput.value = targetItem.name;
    itemCategoryInput.value = targetItem.category;
    itemQuantityInput.value = targetItem.quantity;
    itemExpiryInput.value = targetItem.expiryDate;

    formHeading.textContent = `Editing: ${targetItem.name}`;
    submitBtn.textContent = "Save Changes";
    cancelEditBtn.classList.remove("hidden");
    itemNameInput.focus();
  }
});

// Initialize default form date and render on page load
resetForm();
render();
