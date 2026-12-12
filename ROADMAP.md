# Fridge Feed — Roadmap

Each milestone below produces a working version of **Fridge Feed** that you can open directly in a browser (`index.html`) and test end-to-end.

---

## Milestone 1: Minimal Working Inventory & Expiration Tracker (MVP)
*The smallest version that works: add items, see what's in the fridge, and spot what's expiring soon.*

- [x] Create basic `index.html`, `styles.css`, and `app.js` structure.
- [x] Build the **Add Item** form (Name, Category, Quantity, Expiration Date).
- [x] Render the **Inventory List** sorted by soonest expiration date.
- [x] Calculate and display color-coded **Expiration Badges** (`Expired`, `Use Soon` within 3 days, `Fresh`).
- [x] Support basic **Remove** and **Edit** actions on inventory items.
- [x] Save and load inventory items in `localStorage` so data persists on page refresh.

**How to test in browser:** Open `index.html`, add 2–3 items with different expiration dates, verify the countdown badges appear in the right order, edit or delete an item, and refresh the page to confirm your items remain.

---

## Milestone 2: Activity Feed, Sticky Notes & Demo Data
*Turn the inventory into a "Fridge Feed" with automatic timeline logs, sticky notes, and instant demo data.*

- [x] Add the **Fridge Feed** sidebar panel next to the inventory.
- [x] Automatically log inventory actions to the feed with timestamps (e.g., *"Added Milk"*, *"Used up Eggs"*, *"Tossed Spinach"*).
- [x] Add a **Sticky Note composer** at the top of the feed to post custom messages/reminders on the fridge.
- [x] Split item removal into **"Used Up"** vs. **"Tossed"** actions to distinguish consumed food from food waste.
- [x] Add **"Load Demo Data"** and **"Clear All"** buttons so the app can be tested immediately with realistic sample items and feed posts.

**How to test in browser:** Click "Load Demo Data" to populate the fridge, mark an item as "Used Up", post a sticky note in the feed, and verify both appear at the top of the chronological timeline and persist on reload.

---

## Milestone 3: Connected Shopping List & "Use Soon" Alert Banner
*Close the loop when items run out and highlight urgent items at the top of the dashboard.*

- [x] Build the **Shopping List** panel with manual add and delete controls.
- [x] Connect Inventory → Shopping List: when an item is marked **"Used Up"** or **"Tossed"** (or via a 1-click button), offer/add it directly to the Shopping List.
- [x] Connect Shopping List → Inventory: add a **"Restock to Fridge"** action on shopping list items that moves them back into the inventory with a fresh expiration date and logs the restock in the feed.
- [x] Add a prominent **"Use Soon / Attention" alert banner** at the top of the inventory highlighting items expiring within 3 days or already expired.

**How to test in browser:** Mark an item as "Used Up" and move it to the Shopping List, then click "Restock" from the Shopping List to send it back into the fridge inventory and see the round-trip logged in the feed.

---

## Milestone 4: Search, Storage Zone Filters & Waste Scorecard (Nice-to-Haves)
*Polish the dashboard with fast filtering across storage zones and a visual waste vs. used tracker.*

- [x] Add **Storage Zones** (`Fridge`, `Freezer`, `Pantry`) to items and filter pills (`All`, `Fridge`, `Freezer`, `Pantry`, `Expiring Soon`).
- [x] Add a live **Search Bar** and **Category Filter** dropdown to quickly find items.
- [x] Add the **Waste vs. Used Scorecard** in the header (tracking total items Used Up vs. Tossed, plus current Freshness percentage).
- [x] Final UI/UX polish, responsive mobile/desktop layout adjustments, and empty-state illustrations.

**How to test in browser:** Filter items by `Freezer` or `Expiring Soon`, type in the search bar to filter in real time, and use/toss items to watch the header Waste Scorecard update live.
