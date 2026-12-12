/**
 * Fridge Feed — Milestone 3: Connected Shopping List & "Use Soon" Alert Banner
 *
 * Key Architecture Pattern: State -> Save -> Render
 * 1. Keep app data in three JavaScript arrays:
 *    - `items` (current fridge inventory)
 *    - `shoppingList` (items to buy)
 *    - `feedPosts` (chronological activity logs & sticky notes)
 * 2. Every mutation updates state, logs relevant events to the feed,
 *    persists to `localStorage`, and calls `render()`.
 */

const STORAGE_KEY = "fridgeFeed_milestone1_items";
const FEED_STORAGE_KEY = "fridgeFeed_feed";
const SHOPPING_STORAGE_KEY = "fridgeFeed_shopping";
const MAX_FEED_POSTS = 100;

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

// Default shelf life (in days) used when restocking an item from the Shopping List
const DEFAULT_SHELF_LIFE_DAYS = {
  Produce: 5,
  Dairy: 7,
  Eggs: 14,
  Meat: 3,
  Leftovers: 3,
  Drinks: 10,
  Condiments: 30,
  Other: 7,
};

// Feed Event Emoji Map by post type
const FEED_ICONS = {
  added: "➕",
  edited: "✏️",
  used: "✅",
  tossed: "🗑️",
  note: "📌",
  restocked: "🔄",
  shopping: "🛒",
  system: "ℹ️",
};

// ============================================================================
// 1. Date & Time Helpers
// ============================================================================

/**
 * Generate a YYYY-MM-DD date string offset by `daysOffset` from today.
 * Used for default form dates, restocked items, starter items, and demo data.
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
 * Generate an ISO timestamp offset by `minutesAgo` from now (used for realistic demo timestamps).
 */
function getPastIsoTimestamp(minutesAgo) {
  return new Date(Date.now() - minutesAgo * 60 * 1000).toISOString();
}

/**
 * Format an ISO timestamp into a readable relative label ("Just now", "12m ago", "2h ago")
 * or a short calendar date/time for older entries.
 */
function formatTimestamp(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "Just now";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// ============================================================================
// 2. State, Demo Data & LocalStorage Helpers
// ============================================================================

function getStarterItems() {
  return [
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
}

function getDemoItems() {
  return [
    {
      id: "demo-1",
      name: "Leftover Pad Thai",
      category: "Leftovers",
      quantity: "1 container",
      expiryDate: getDateOffsetString(-1), // Expired
    },
    {
      id: "demo-2",
      name: "Baby Spinach",
      category: "Produce",
      quantity: "1 bag",
      expiryDate: getDateOffsetString(0), // Expires today
    },
    {
      id: "demo-3",
      name: "Whole Milk",
      category: "Dairy",
      quantity: "1/2 gallon",
      expiryDate: getDateOffsetString(2), // Use Soon
    },
    {
      id: "demo-4",
      name: "Chicken Breast",
      category: "Meat",
      quantity: "1.5 lbs",
      expiryDate: getDateOffsetString(3), // Use Soon
    },
    {
      id: "demo-5",
      name: "Pasture-Raised Eggs",
      category: "Eggs",
      quantity: "12 eggs",
      expiryDate: getDateOffsetString(10), // Fresh
    },
    {
      id: "demo-6",
      name: "Cold Brew Coffee",
      category: "Drinks",
      quantity: "1 bottle",
      expiryDate: getDateOffsetString(7), // Fresh
    },
  ];
}

function getDemoFeed() {
  return [
    {
      id: "demo-post-1",
      type: "note",
      message: "Let's use the baby spinach in tonight's pasta before it wilts!",
      timestamp: getPastIsoTimestamp(5),
    },
    {
      id: "demo-post-2",
      type: "added",
      message: "Added Pasture-Raised Eggs (12 eggs)",
      timestamp: getPastIsoTimestamp(35),
    },
    {
      id: "demo-post-3",
      type: "used",
      message: "Used up Sourdough Bread (1 loaf)",
      timestamp: getPastIsoTimestamp(140),
    },
    {
      id: "demo-post-4",
      type: "tossed",
      message: "Tossed Strawberries (1/2 carton)",
      timestamp: getPastIsoTimestamp(360),
    },
    {
      id: "demo-post-5",
      type: "note",
      message: "Cold brew is in the door shelf — help yourself!",
      timestamp: getPastIsoTimestamp(1500),
    },
  ];
}

function getDemoShoppingList() {
  return [
    {
      id: "demo-shop-1",
      name: "Strawberries",
      category: "Produce",
      quantity: "1 carton",
    },
    {
      id: "demo-shop-2",
      name: "Greek Yogurt",
      category: "Dairy",
      quantity: "1 tub",
    },
    {
      id: "demo-shop-3",
      name: "Sourdough Bread",
      category: "Other",
      quantity: "1 loaf",
    },
  ];
}

/**
 * Load inventory items from localStorage.
 * Only seeds starter items on a true first visit (`null`), so clicking "Clear All"
 * keeps the fridge empty across page reloads.
 */
function loadItems() {
  const savedJson = localStorage.getItem(STORAGE_KEY);
  if (savedJson !== null) {
    try {
      return JSON.parse(savedJson);
    } catch (err) {
      console.error("Failed to parse saved items, starting fresh.", err);
    }
  }

  const starterItems = getStarterItems();
  saveItems(starterItems);
  return starterItems;
}

function saveItems(itemsArray) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(itemsArray));
}

/**
 * Load Fridge Feed posts from localStorage.
 * Seeds a single welcome note on first visit (`null`).
 */
function loadFeed() {
  const savedJson = localStorage.getItem(FEED_STORAGE_KEY);
  if (savedJson !== null) {
    try {
      return JSON.parse(savedJson);
    } catch (err) {
      console.error("Failed to parse saved feed, starting fresh.", err);
    }
  }

  const starterFeed = [
    {
      id: "post-welcome",
      type: "note",
      message: "Welcome to Fridge Feed! Add items or stick a reminder note here.",
      timestamp: new Date().toISOString(),
    },
  ];
  saveFeed(starterFeed);
  return starterFeed;
}

function saveFeed(postsArray) {
  localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify(postsArray));
}

/**
 * Load Shopping List items from localStorage.
 */
function loadShoppingList() {
  const savedJson = localStorage.getItem(SHOPPING_STORAGE_KEY);
  if (savedJson !== null) {
    try {
      return JSON.parse(savedJson);
    } catch (err) {
      console.error("Failed to parse saved shopping list, starting fresh.", err);
    }
  }

  saveShoppingList([]);
  return [];
}

function saveShoppingList(listArray) {
  localStorage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(listArray));
}

// Application state
let items = loadItems();
let feedPosts = loadFeed();
let shoppingList = loadShoppingList();

// Transient inline prompt shown after marking an item "Used Up" or "Tossed"
let pendingShopPrompt = null;

/**
 * Create and prepend a new timestamped entry to the Fridge Feed.
 */
function addFeedPost(type, message) {
  const newPost = {
    id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    message,
    timestamp: new Date().toISOString(),
  };

  feedPosts.unshift(newPost);
  if (feedPosts.length > MAX_FEED_POSTS) {
    feedPosts = feedPosts.slice(0, MAX_FEED_POSTS);
  }
  saveFeed(feedPosts);
}

/**
 * Check whether an item with the same name is already in the Shopping List.
 */
function isOnShoppingList(name) {
  const normalized = name.trim().toLowerCase();
  return shoppingList.some(
    (entry) => entry.name.trim().toLowerCase() === normalized
  );
}

/**
 * Add an item to the Shopping List (preventing duplicate names) and log to the feed.
 */
function addToShoppingList({ name, category, quantity }) {
  const trimmedName = name.trim();
  const trimmedQty = quantity.trim() || "1";
  if (!trimmedName || isOnShoppingList(trimmedName)) return false;

  const newShopItem = {
    id: `shop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName,
    category: CATEGORY_ICONS[category] ? category : "Other",
    quantity: trimmedQty,
  };

  shoppingList.unshift(newShopItem);
  saveShoppingList(shoppingList);
  addFeedPost("shopping", `Added ${trimmedName} (${trimmedQty}) to shopping list`);
  return true;
}

// ============================================================================
// 3. Expiration Date Math
// ============================================================================

/**
 * Given a "YYYY-MM-DD" string, calculate how many calendar days remain from today
 * and return a status object used for styling and badge text.
 */
function getExpirationInfo(expiryDateStr) {
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Splitting avoids UTC timezone shifts on YYYY-MM-DD strings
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
// 4. DOM Elements & Rendering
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

// Milestone 2 DOM elements
const loadDemoBtn = document.getElementById("load-demo-btn");
const clearAllBtn = document.getElementById("clear-all-btn");
const noteForm = document.getElementById("note-form");
const noteInput = document.getElementById("note-input");
const feedListEl = document.getElementById("feed-list");
const feedCountEl = document.getElementById("feed-count");

// Milestone 3 DOM elements
const attentionBannerEl = document.getElementById("attention-banner");
const shopPromptEl = document.getElementById("shop-prompt");
const shoppingForm = document.getElementById("shopping-form");
const shoppingNameInput = document.getElementById("shopping-name");
const shoppingQuantityInput = document.getElementById("shopping-quantity");
const shoppingCategoryInput = document.getElementById("shopping-category");
const shoppingListEl = document.getElementById("shopping-list");
const shoppingCountEl = document.getElementById("shopping-count");

/**
 * Escape HTML characters so user input cannot inject unintended HTML tags.
 */
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Render status count pills in the header.
 */
function renderHeader(sortedItems) {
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
}

/**
 * Render the prominent "Use Soon / Attention" alert banner at the top of the inventory
 * whenever items are expired or expiring within 3 days.
 */
function renderAttentionBanner(sortedItems) {
  const expiredItems = [];
  const soonItems = [];

  sortedItems.forEach((item) => {
    const info = getExpirationInfo(item.expiryDate);
    if (info.statusKey === "expired") {
      expiredItems.push({ item, info });
    } else if (info.statusKey === "soon") {
      soonItems.push({ item, info });
    }
  });

  if (expiredItems.length === 0 && soonItems.length === 0) {
    attentionBannerEl.classList.add("hidden");
    attentionBannerEl.classList.remove("attention-urgent", "attention-warning");
    attentionBannerEl.innerHTML = "";
    return;
  }

  const isUrgent = expiredItems.length > 0;
  attentionBannerEl.classList.remove("hidden", "attention-urgent", "attention-warning");
  attentionBannerEl.classList.add(isUrgent ? "attention-urgent" : "attention-warning");

  const summaryParts = [];
  if (expiredItems.length > 0) {
    summaryParts.push(
      `${expiredItems.length} expired`
    );
  }
  if (soonItems.length > 0) {
    summaryParts.push(
      `${soonItems.length} expiring within 3 days`
    );
  }

  const detailLines = [];
  if (expiredItems.length > 0) {
    const names = expiredItems
      .map(({ item }) => `<strong>${escapeHtml(item.name)}</strong>`)
      .join(", ");
    detailLines.push(`Expired: ${names}`);
  }
  if (soonItems.length > 0) {
    const names = soonItems
      .map(({ item, info }) => `<strong>${escapeHtml(item.name)}</strong> (${escapeHtml(info.label)})`)
      .join(", ");
    detailLines.push(`Use soon: ${names}`);
  }

  attentionBannerEl.innerHTML = `
    <span class="attention-icon" aria-hidden="true">${isUrgent ? "🚨" : "⚠️"}</span>
    <div class="attention-content">
      <div class="attention-title">Attention Needed — ${summaryParts.join(" &amp; ")}</div>
      <div class="attention-items">${detailLines.join(" &bull; ")}</div>
    </div>
  `;
}

/**
 * Render the inline prompt offering to add a just-removed item to the Shopping List.
 */
function renderShopPrompt() {
  if (!pendingShopPrompt) {
    shopPromptEl.classList.add("hidden");
    shopPromptEl.innerHTML = "";
    return;
  }

  shopPromptEl.classList.remove("hidden");
  shopPromptEl.innerHTML = `
    <span>
      Marked <strong>${escapeHtml(pendingShopPrompt.name)}</strong> as ${escapeHtml(pendingShopPrompt.actionLabel)} — add it to your Shopping List?
    </span>
    <div class="shop-prompt-actions">
      <button type="button" class="btn btn-primary shopping-add-btn" data-action="confirm-shop-prompt">
        + Add to Shopping List
      </button>
      <button type="button" class="btn btn-secondary" data-action="dismiss-shop-prompt">
        Dismiss
      </button>
    </div>
  `;
}

/**
 * Render the sorted inventory cards with Edit, + Shop, Used Up, and Tossed buttons.
 */
function renderInventory(sortedItems) {
  if (sortedItems.length === 0) {
    inventoryListEl.innerHTML = `
      <div class="empty-state">
        <p>Your fridge is currently empty! Add an item above or click <strong>Load Demo Data</strong>.</p>
      </div>
    `;
    return;
  }

  inventoryListEl.innerHTML = sortedItems
    .map((item) => {
      const info = getExpirationInfo(item.expiryDate);
      const icon = CATEGORY_ICONS[item.category] || "📦";
      const alreadyOnList = isOnShoppingList(item.name);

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
              <button
                type="button"
                class="btn btn-shop"
                data-action="shop"
                data-id="${escapeHtml(item.id)}"
                ${alreadyOnList ? "disabled" : ""}
              >
                ${alreadyOnList ? "✓ On List" : "+ Shop"}
              </button>
              <button type="button" class="btn btn-success" data-action="use" data-id="${escapeHtml(item.id)}">
                Used Up
              </button>
              <button type="button" class="btn btn-danger" data-action="toss" data-id="${escapeHtml(item.id)}">
                Tossed
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

/**
 * Render the Shopping List panel with Restock to Fridge and Delete buttons.
 */
function renderShoppingList() {
  const count = shoppingList.length;
  shoppingCountEl.textContent = count === 1 ? "1 item" : `${count} items`;

  if (count === 0) {
    shoppingListEl.innerHTML = `
      <div class="empty-state">
        <p>Shopping list is empty. Add items above or send finished items here from your fridge!</p>
      </div>
    `;
    return;
  }

  shoppingListEl.innerHTML = shoppingList
    .map((entry) => {
      const icon = CATEGORY_ICONS[entry.category] || "📦";
      const shelfDays = DEFAULT_SHELF_LIFE_DAYS[entry.category] || 7;

      return `
        <article class="shopping-item" data-id="${escapeHtml(entry.id)}">
          <div class="shopping-item-main">
            <span class="shopping-item-name">${icon} ${escapeHtml(entry.name)}</span>
            <span class="shopping-item-meta">
              Qty: ${escapeHtml(entry.quantity)} &bull; ${escapeHtml(entry.category)}
            </span>
          </div>
          <div class="shopping-item-actions">
            <button
              type="button"
              class="btn btn-success"
              data-action="restock"
              data-id="${escapeHtml(entry.id)}"
              title="Move back to fridge with a fresh +${shelfDays} day expiration date"
            >
              Restock to Fridge
            </button>
            <button
              type="button"
              class="btn btn-danger"
              data-action="delete-shop"
              data-id="${escapeHtml(entry.id)}"
            >
              Delete
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

/**
 * Render the chronological Fridge Feed sidebar (sticky notes + auto-logged actions).
 */
function renderFeed() {
  const count = feedPosts.length;
  feedCountEl.textContent = count === 1 ? "1 post" : `${count} posts`;

  if (count === 0) {
    feedListEl.innerHTML = `
      <div class="empty-state">
        <p>No activity yet. Stick a note above or update your fridge inventory!</p>
      </div>
    `;
    return;
  }

  feedListEl.innerHTML = feedPosts
    .map((post) => {
      const icon = FEED_ICONS[post.type] || "ℹ️";
      const safeType = FEED_ICONS[post.type] ? post.type : "system";
      const timeLabel = formatTimestamp(post.timestamp);
      const fullTime = new Date(post.timestamp).toLocaleString();
      const deleteButtonHtml =
        safeType === "note"
          ? `<button type="button" class="btn-note-delete" data-action="delete-post" data-id="${escapeHtml(post.id)}" title="Delete sticky note" aria-label="Delete sticky note">&times;</button>`
          : "";

      return `
        <article class="feed-item feed-type-${safeType}" data-id="${escapeHtml(post.id)}">
          <div class="feed-item-body">
            <p class="feed-item-message">${icon} ${escapeHtml(post.message)}</p>
            <time class="feed-item-time" datetime="${escapeHtml(post.timestamp)}" title="${escapeHtml(fullTime)}">
              ${escapeHtml(timeLabel)}
            </time>
          </div>
          ${deleteButtonHtml}
        </article>
      `;
    })
    .join("");
}

/**
 * Master render function: updates header, alert banner, inventory, shopping list, and feed.
 */
function render() {
  const sortedItems = [...items].sort((a, b) =>
    a.expiryDate.localeCompare(b.expiryDate)
  );

  renderHeader(sortedItems);
  renderAttentionBanner(sortedItems);
  renderShopPrompt();
  renderInventory(sortedItems);
  renderShoppingList();
  renderFeed();
}

// ============================================================================
// 5. Form & Button Event Listeners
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

// Handle Add / Edit Item Form Submit
itemForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const existingId = itemIdInput.value.trim();
  const name = itemNameInput.value.trim();
  const category = itemCategoryInput.value;
  const quantity = itemQuantityInput.value.trim();
  const expiryDate = itemExpiryInput.value;

  if (!name || !quantity || !expiryDate) return;

  if (existingId) {
    items = items.map((item) =>
      item.id === existingId
        ? { ...item, name, category, quantity, expiryDate }
        : item
    );
    addFeedPost("edited", `Updated ${name} (${quantity})`);
  } else {
    const newItem = {
      id: `item-${Date.now()}`,
      name,
      category,
      quantity,
      expiryDate,
    };
    items.push(newItem);
    addFeedPost("added", `Added ${name} (${quantity})`);
  }

  saveItems(items);
  resetForm();
  render();
});

// Cancel Edit button
cancelEditBtn.addEventListener("click", () => {
  resetForm();
});

// Event Delegation: Edit, + Shop, Used Up, or Tossed actions on inventory cards
inventoryListEl.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;
  const targetItem = items.find((item) => item.id === id);
  if (!targetItem) return;

  if (action === "shop") {
    addToShoppingList({
      name: targetItem.name,
      category: targetItem.category,
      quantity: targetItem.quantity,
    });
    render();
  } else if (action === "use" || action === "toss") {
    items = items.filter((item) => item.id !== id);
    if (itemIdInput.value === id) {
      resetForm();
    }

    const actionLabel = action === "use" ? "Used Up" : "Tossed";
    if (action === "use") {
      addFeedPost("used", `Used up ${targetItem.name} (${targetItem.quantity})`);
    } else {
      addFeedPost("tossed", `Tossed ${targetItem.name} (${targetItem.quantity})`);
    }

    // Offer 1-click move to Shopping List unless already on the list
    pendingShopPrompt = isOnShoppingList(targetItem.name)
      ? null
      : {
          name: targetItem.name,
          category: targetItem.category,
          quantity: targetItem.quantity,
          actionLabel,
        };

    saveItems(items);
    render();
  } else if (action === "edit") {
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

// Event Delegation: Post-removal "Add to Shopping List" prompt banner
shopPromptEl.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  if (button.dataset.action === "confirm-shop-prompt" && pendingShopPrompt) {
    addToShoppingList(pendingShopPrompt);
    pendingShopPrompt = null;
    render();
  } else if (button.dataset.action === "dismiss-shop-prompt") {
    pendingShopPrompt = null;
    render();
  }
});

// Shopping List manual add form
shoppingForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = shoppingNameInput.value.trim();
  const quantity = shoppingQuantityInput.value.trim() || "1";
  const category = shoppingCategoryInput.value;
  if (!name) return;

  addToShoppingList({ name, category, quantity });
  shoppingForm.reset();
  shoppingQuantityInput.value = "1";
  render();
});

// Event Delegation: Restock to Fridge or Delete on Shopping List items
shoppingListEl.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const action = button.dataset.action;
  const id = button.dataset.id;
  const shopItem = shoppingList.find((entry) => entry.id === id);
  if (!shopItem) return;

  if (action === "delete-shop") {
    shoppingList = shoppingList.filter((entry) => entry.id !== id);
    saveShoppingList(shoppingList);
    render();
  } else if (action === "restock") {
    // 1. Remove from Shopping List
    shoppingList = shoppingList.filter((entry) => entry.id !== id);
    saveShoppingList(shoppingList);

    // 2. Add back into Fridge Inventory with a fresh category-based expiration date
    const shelfDays = DEFAULT_SHELF_LIFE_DAYS[shopItem.category] || 7;
    const freshExpiryDate = getDateOffsetString(shelfDays);
    const restockedItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: shopItem.name,
      category: shopItem.category,
      quantity: shopItem.quantity,
      expiryDate: freshExpiryDate,
    };
    items.push(restockedItem);
    saveItems(items);

    // 3. Log the restock in the Fridge Feed
    addFeedPost(
      "restocked",
      `Restocked ${shopItem.name} (${shopItem.quantity}) to fridge (exp ${freshExpiryDate})`
    );

    render();
  }
});

// Sticky Note Composer submit
noteForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const noteText = noteInput.value.trim();
  if (!noteText) return;

  addFeedPost("note", noteText);
  noteInput.value = "";
  render();
});

// Event Delegation: Delete individual sticky notes from the feed
feedListEl.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action='delete-post']");
  if (!button) return;

  const postId = button.dataset.id;
  feedPosts = feedPosts.filter((post) => post.id !== postId);
  saveFeed(feedPosts);
  render();
});

// Load Demo Data button
loadDemoBtn.addEventListener("click", () => {
  const hasExistingData =
    items.length > 0 || feedPosts.length > 0 || shoppingList.length > 0;
  if (
    hasExistingData &&
    !window.confirm(
      "Replace your current fridge items, shopping list, and feed with demo data?"
    )
  ) {
    return;
  }

  items = getDemoItems();
  feedPosts = getDemoFeed();
  shoppingList = getDemoShoppingList();
  pendingShopPrompt = null;
  saveItems(items);
  saveFeed(feedPosts);
  saveShoppingList(shoppingList);
  resetForm();
  render();
});

// Clear All button
clearAllBtn.addEventListener("click", () => {
  if (items.length === 0 && feedPosts.length === 0 && shoppingList.length === 0) {
    return;
  }

  if (
    !window.confirm(
      "Clear all fridge items, shopping list items, and feed history? This cannot be undone."
    )
  ) {
    return;
  }

  items = [];
  feedPosts = [];
  shoppingList = [];
  pendingShopPrompt = null;
  saveItems(items);
  saveFeed(feedPosts);
  saveShoppingList(shoppingList);
  resetForm();
  render();
});

// Initialize default form date and render on page load
resetForm();
render();
