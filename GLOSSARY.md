# Pet Home Game

A browser-based game for children centered on a cute pet in a customizable home. The first version focuses on hatching one kitten, playing short games, and earning cosmetic choices.

## Language

**Pet**:
The player's cute animal companion that wanders around the **Room** after growing up and may interact with **Room Items**.
_Avoid_: Avatar

**Starter Egg**:
The free egg a new save receives to hatch its first **Pet**, which is chosen at random from all configured **Pet Definitions**.
_Avoid_: Paid egg

**Hatchling**:
The young **Pet** that emerges from its egg (the **Starter Egg** for the first **Pet**, a bought egg for later **Pets**) and stays in the broken shell during the **Baby Stage**.
_Avoid_: Baby (when referring to the whole stage)

**Baby Stage**:
The first growth stage after hatching, when the **Hatchling** remains in its broken shell and needs a few **Bottle Prompts** handled before becoming a **Grown Pet**.
_Avoid_: Egg stage

**Bottle Prompt**:
A pictogram thought bubble asking the player to drag the free reusable bottle from inventory onto the **Hatchling**.
_Avoid_: Hunger meter, chore

**Grown Pet**:
A **Pet**'s permanent fully grown form, which wanders around the **Room** and has no further age stages.
_Avoid_: Adult stage (when referring to an ongoing lifecycle)

**Pet Definition**:
The config-driven content entry for a **Pet** in the `pets` section of `public/config/game.json`: a stable id (distinct from an individual **Pet ID**), localized `displayName` (German and English), `defaultNames`, allowed **Palette** and **Pattern** ID lists, and `assets` references for its **Grown Pet** sprite, **Hatchling**, egg, and **Palette** definition asset (`assets.palettes`). A **Pet Definition** with an `eggPrice` can be bought as an egg in the shop whenever no other egg or **Hatchling** is waiting; owning one or more **Pets** of that definition never removes or blocks its egg. A fresh save's randomly chosen starting **Pet** hatches from the free **Starter Egg**; the **Starter Egg** itself is not sold, but the starter's animal egg remains purchasable. Adding a **Pet** is one **Pet Definition** plus its SVG assets and palette definition asset.
_Avoid_: Pet type, species config

**Pet ID**:
The unique, stable identity of one individual **Pet** in a save, distinct from its **Pet Definition** id. Several **Pets** of the same **Pet Definition** have different **Pet IDs** and independently keep their own name, **Coat**, **Coat Section** choices, outfits, stage, progress, position, and UI selection. Pet IDs are never reused within a save after a **Pet** leaves (**Pet Exchange** or debug deletion); reset discards the save and starts a fresh save with a clean counter starting at 1.
_Avoid_: Pet type, species id, slot number

**Pet Name**:
A **Pet**'s name: 1–16 letters `a–z`, stored lowercase and rendered with its first letter capitalised. Every **Grown Pet** has one, so every **Grown Pet** fits an **Exchange Code**.
_Avoid_: Nickname, label

**Hatch Center**:
The horizontal origin of the dynamic **Room** layout: the x position where the egg and **Hatchling** appear (center-relative cqw coordinate 0, positive right). Placements are defined relative to it, collision resolution shifts colliding objects away from it, its **Hatch Anchor** footprint is reserved so placed objects never cover the egg or **Hatchling**, and the initial view frames it together with the **Wardrobe**.

**Hatch Anchor**:
The reserved growth-stage footprint centered on the **Hatch Center** that covers the rendered egg and **Hatchling** sizes (width `16/11 × pet size`, height `18/11 × pet size`, at `52%` Room height). Layout collision resolution shifts any intersecting placed object outward to leave a `0.5` cqw gap from it in every Pet stage.
_Avoid_: Room center, spawn point

**Coat**:
An individual **Pet**'s look: its drawn **Palette** and **Pattern** plus a chosen **Palette** ID for each **Coat Section** (**Fur**, **Belly**, **Markings**). The base **Palette** and **Pattern** are drawn once when the **Pet** is created and never redrawn; the section choices start equal to the drawn **Palette** and may be changed for free through the **Makeup Mirror**. A **Coat** is stored with the **Pet** in the save and is purely cosmetic.
_Avoid_: Skin, variant, skin color, color scheme

**Coat Section**:
One of the independently recolorable parts of a **Coat** — **Fur**, **Belly**, or **Markings**. Each section controls a disjoint group of palette-role colors (**Fur**: `furLight`, `furMid`, `furDark`, `outline`; **Belly**: `bellyLight`, `bellyDark`; **Markings**: `marking`) and offers the **Pet Definition**'s **Palettes** as its fixed color choices. Choosing a section's color never changes the drawn base **Palette** or **Pattern**.
_Avoid_: skin part, body part

**Palette**:
The named, species-appropriate color theme of a **Coat**, declared as a lowercase kebab-case ID in its **Pet Definition** and colored in the art layer. The first listed palette of a **Pet Definition** is its deterministic fallback default.
_Avoid_: Skin color, color set

**Pattern**:
The named set of markings on a **Pet**'s base art, including `plain` for no markings, declared as a lowercase kebab-case ID and paired independently with a **Palette** to form a **Coat**. `plain` is the deterministic fallback default.
_Avoid_: Marking, variant

**Pet Exchange**:
The one-way move of one **Grown Pet** from one device's save to another's. Settings offers **Send a Pet** and **Receive a Pet** directly, the send chooser shows every eligible **Pet** itself (including several of one **Pet Definition**, targeted by **Pet ID**), the sending device shows the **Exchange Code** as a QR code, the receiving device reads it (by scanning the QR code, opening its game link with a normal QR scanner, or entering the code) and receives a new independent **Pet** at the center of its **Room** even if it already owns that **Pet Definition**, and the sending device redeems the **Thank-you Code** QR to let that exact **Pet** leave and collect the coin bonus. Codes are reusable and receiving never rejects because of ownership. Outfits stay on the sending device.
_Avoid_: Sharing (when it implies a copy), swap, trade

**Exchange Code**:
The self-contained code for a **Pet Exchange**, shown as a QR code on the send screen whose content is a game link built from the current page URL with the code in its `exchange` query parameter. The code itself carries the **Pet Definition**, **Coat**, and name of the **Pet** being sent (not an individual **Pet ID**); it involves no server and no server-stored or expiring link. Opening the QR's game link launches the game and receives a **Pet** directly; the same code or link may be received repeatedly, each time creating a new independent **Pet**.
_Avoid_: Share link, pet link (when it implies a server-hosted or expiring link)

**Thank-you Code**:
The code the receiving device shows after receiving a **Pet** in a **Pet Exchange** (as a QR code encoding the same code string). When the sending device redeems it while the **Exchange Code** for that **Pet** is open, the **Pet** leaves the sending device and its **Coins** are topped up by the thank-you bonus.
_Avoid_: Payment, tip

**Room**:
The pet's home space that the player decorates with **Cosmetics**. Its canvas is dynamic and anchored at the **Hatch Center**: it frames the egg and **Wardrobe** side by side on the reference portrait phone, grows left and right as **Room Items** are placed, and keeps the reserved egg/**Hatchling** footprint clear so neither placed objects nor the growth-stage anchor overlap.
_Avoid_: House (when referring to the customizable play space)

**Whistle**:
The fixed bottom-right control on the **Room** screen that opens the **Whistle chooser** to call a **Grown Pet**. It is shown only while the player has at least one **Grown Pet**, and it is free and unlimited with no cooldown.
_Avoid_: bell, horn, call button

**Whistle chooser**:
The dialog opened by the **Whistle**, listing every **Grown Pet** in acquisition order as a picture button with its **Coat**, **Pet Name**, and species; choosing one calls that **Grown Pet**, while the back button returns to the **Room** without calling anyone.
_Avoid_: pet menu, selector

**Pet Call**:
Choosing a **Grown Pet** in the **Whistle chooser** so it walks to the horizontal centre of the current **Room** viewport at a random floor height within the walkable floor bounds (drawn once per call and used for both the target and any out-of-view auto-move, clamped into the walkable floor bounds), so it may arrive at a different height than it started. A **Pet** already visible (including partially at a viewport edge) stays put and walks to the centre using the existing wandering movement; a **Pet** wholly outside the viewport is auto-moved first to just outside the nearer horizontal viewport edge (half a **Pet** width plus a small edge margin, at that same random floor height, clamped into the walkable floor bounds), so it enters from that side and is visible in the viewport within 1 second. A call is session-only and has no side effects.
_Avoid_: summon, recall, command, teleport

**Call all pets**:
Choosing every **Grown Pet** at once from the **Whistle chooser** via the **Call all pets** button (`whistle-call-all`). Each **Grown Pet** is called independently using the same per-Pet **Pet Call** rule: each gets its own random floor height drawn once per call, its own auto-move to just outside the nearer viewport edge when out of view, and its own call target at the horizontal centre of the viewport. Each ends any active **Room Item** interaction without satisfying a **Desire** or completing a **Room Prompt**, resets its own wander/autonomous targets, and resumes normal wandering on arrival. Starting to drag one called **Pet** cancels only that **Pet**'s call. The call is session-only, free, unlimited, and adds no save/config fields.

**Minigame**:
A short, replayable activity that awards **Coins** when completed.
_Avoid_: Task, chore

**Coin**:
The game's earned currency, awarded by **Minigames** and spent on **Cosmetics**.
_Avoid_: Premium currency, paid currency

**Cosmetic**:
A non-essential visual item, such as a pet outfit or room accessory, bought with **Coins**.
_Avoid_: Upgrade, power-up

**Closet**:
The place where the player views one **Pet** up close and buys, equips, and changes that **Pet**'s own outfits and accessories. It opens when the **Pet** is dropped on the **Wardrobe**; each **Pet** has its own.
_Avoid_: Room catalog

**Wardrobe**:
The always-present room object (**Wardrobe**) that opens a **Pet**'s **Closet** when that **Pet** is dropped on it. It is a fixture, not a **Room Item**: it is never bought, removed, desired, or played with.
_Avoid_: Closet button

**Room Item**:
A room **Cosmetic** that appears at its defined center-relative placement when purchased: `x` is a signed cqw horizontal offset from the **Hatch Center** and `y` is a Room-height percent. An interactable Room Item (one with a non-null interaction, whether a pet-play interaction such as the sofa, trampoline, or swing or a drop-dialog interaction such as the **Makeup Mirror**) stays in the Room permanently and cannot be removed or re-placed once bought; a non-interactable Room Item can be removed back to owned inventory without cost. The shared layout resolves rendered footprints so placed objects never overlap, shifting colliding objects outward and growing the Room canvas to fit them. Pet-play Room Items may trigger a short pet animation and are the only Room Items that can be **Desire** or autonomous play targets; drop-dialog Room Items open their dialog when a **Grown Pet** is dropped on them and have no pet play or autonomous interaction.
_Avoid_: Furniture (when referring to every kind of room cosmetic)

**Makeup Mirror**:
A purchasable, permanent **Room Item** (7 **Coins**) whose drop dialog shows a **Grown Pet** in the shared **Closet** close-up stage and edits its **Coat Section** colors for free. It is a drop-dialog object with no pet play or autonomous interaction: it is never a **Desire** or autonomous play target, has no play interaction spot, and has no **Room Prompt**.
_Avoid_: Vanity (in player-facing text unless localized copy chooses it as the item name)

**Room Prompt**:
An optional, non-timed suggestion to try or own a **Room Item** or set of items; completing one gives a small celebration but no coins or gameplay advantage.
_Avoid_: Quest (when referring to a suggestion with no deadline or penalty)

**Snack**:
A depletable consumable (a cookie) bought in the shop and fed to the **Grown Pet**; feeding consumes one and may satisfy a **Desire**.
_Avoid_: Food, treat (when referring to the cookie inventory)

**Desire**:
A temporary wish of the **Grown Pet** for a **Snack** or for a placed, owned, pet-play **Room Item**; fulfilling it makes the pet **Super-happy** and shows hearts.
_Avoid_: Need, mood, stat (when referring to the desire system)

**Super-happy**:
The highest **Pet** expression, shown when a **Desire** is fulfilled; accompanied by hearts and a bouncy, sparkly animation.
_Avoid_: Ecstatic, overjoyed

**Accessory Category**:
A group of pet outfits that occupy the same body slot (sunglasses, hats, scarfs, shoes); wearing one excludes others in the same category.
_Avoid_: Outfit slot, equipment slot

**Debug Menu**:
A developer-only panel shown only when the `?debug` GET parameter is present; it offers cheat actions and is absent from normal play.
_Avoid_: Cheat menu (in player-facing text)
