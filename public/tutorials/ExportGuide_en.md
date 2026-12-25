# Blueprint Export Detailed Guide

This guide explains each function option in the order they appear in the export window, from top to bottom.

---

## 1. Top Toolbar (Configuration & Automation)

At the very top of the window, there is a row of buttons for managing input state and translation:

1. **Enable Staging**: When checked, the content you filled in will be preserved even if you close the window. Click "Reset Content" to clear it.
2. **Language Switch**: Click to switch the language version currently being edited. You can write specific names and descriptions for different languages.
3. **Auto Translate**: Clicking this will use AI to automatically fill in translations for all other languages based on the text you currently entered.
4. **Auto Translate Config**: Set up the API Key and model address required for AI translation.

---

## 2. Core Information Area (Required & Optional)

This is the basic identity of the blueprint:

### 1. Building Name (Required)
- **Explanation**: Determines the saved file name.
- **Restrictions**: Cannot contain `< > : " / \ | ? *`.
- **Validation**: "Name Valid" or an error message will be displayed in real-time below the input box.

### 2. Description (Optional)
- **Explanation**: Detailed introduction of the building's function or background. Supports multi-line input.

### 3. Author (Optional)
- **Restrictions**: **Cannot contain spaces** or special symbols (such as `@ # $ %`), and cannot start with a number.
- **Suggestion**: Use English or Pinyin, e.g., `Artisan_Li`.

### 4. Export Area
- **Dropdown Menu**: Defaults to "Rectangle".
- **Allowed Area Export**: If you have set up an "Allowed Area" on the map and it contains at least one cell, you can select the corresponding area name here.
- **Whole-map export**: Uses the entire map as the export area. You still select the preview separately. See [whole-map export and recovery](#/tutorial/whole-map).

![Export Area Selection](ExportAreaSelection)

You can create a new allowed area and then use "Expand allowed area" to cover the building range you wish to export.

![Add Export Area](AddExportArea)

Then select this allowed area here and export. This achieves irregular export, exporting only the parts you selected.
Exporting by Allowed Area can greatly reduce unnecessary content being written, making the blueprint cleaner and more precise.
Also, when exporting by Allowed Area, since the box selection is no longer the export area, you are free to choose a better screenshot area.

![Export Area Example](ExportAreaExample)

For example, although the selected box in this blueprint is large, the actual size is determined by your allowed area.
If it is a huge base blueprint, you can split the blueprint size by dividing different export areas to reduce lag during placement.

### 5. Tags (required)

- Click **Select tags** and choose one to five tags. The existing preset categories are available as tags.
- To create a tag, enter a name at the bottom of the picker and click **Add**. Custom names can contain spaces. If five tags are already selected, the new tag is added to the tag library so you can select it later.
- Language versions share the same tag selection. Built-in tags are localized, and custom tags keep their original names. See the [FAQ](#/tutorial/faq) for dynamic filters such as Favorites and Fully compatible.

---

## 3. Advanced Function Cards (Enable as Needed)

These cards will only appear after checking the corresponding options at the bottom:

### 1. Fold Group Info
- **Group Name**: Blueprints with the same group name will be folded together in the library.

![Fold Group Example](FoldGroupExample)

- **Display Order**: The smaller the number, the higher it ranks in the folded list.

![Fold Group Ranking](FoldGroupRanking)

- **Set Cover**: Only one blueprint in a group can serve as the cover.
The design intent of this feature is to allow players to release phased blueprints, such as blueprints of a base at various stages, merging them for easier viewing.

### 2. Related URL
- **URL Name**: e.g., "Video Demo" or "Author's Homepage".

![URL Input Location](UrlInputLocation)

- **URL Address**: Only supports whitelisted domains like BiliBili, YouTube, Xiaoheihe, etc.

![URL Final Effect](UrlFinalEffect)

### 3. Custom Building ID
- **Usage**: If you want to **update and replace** an existing blueprint in the cloud, fill in the original ID of that blueprint. Otherwise, please keep it empty.

![Building ID Input](BuildingIDInput)

Note that updating a blueprint has a 3 to 5-minute delay, and you need to restart the game to truly see the modification effect.

---

### 4. Filter export contents

Enable **Filter export contents after selection** at the bottom of the window. The filter opens after you make the selection, and the game writes the file when you confirm. This dialog replaces the former Export All Items checkbox. The filter screenshots below show the Chinese interface.

![The content filter checkbox at the bottom of the export dialog](images/export/enable-content-filter.jpg)

- The **Contents** tab groups buildings, terrain, items, characters, animals, settings, research, and other entries. Normal exports start with building structures, artificial floors and foundations, natural structures, roofs, and roof areas selected. Whole-map exports include more categories by default.
- The **Mods** tab can exclude a mod's entries even if they are checked in Contents. Parent rows in both tabs support bulk selection.
- Characters and animals require **Character Editor**. Workbench bills and storage settings require **Save Storage Settings**.
- A blueprint gets a **purple badge** when it actually saves extra contents such as characters, animals, items, filth, settings, or research. Whole-map exports keep their **pink badge**.

![Export filter showing categories, entry counts, and bulk selection states](images/export/content-filter.jpg)

---

## 4. Execute Selection
   Note that the screenshot selection is entirely based on **screen coordinates**. The top-left and bottom-right corners you click determine the screenshot range. If you move the camera during the screenshot process, the screenshot range will not change; it will always be the screen position you clicked, not the world coordinates of the game map!

## 5. Mod Report

If you want to know which mod the items in the layout belong to, you can use the Mod Report function.

![Mod Report Button](ModReportBtn)

Click and select the area you want to check for mods.

![Select Mod Report Area](ModReportSelectArea)

In the Mod Report page, you can see the mod content existing in the area.

![Mod Report Details](ModReportDetails)

Among them, **Show** can highlight the mod building cells. If selectable, these items will be selected. The **Delete** button will directly delete these items for you.

![Mod Report Highlight](ModReportHighlight)

And **Replace** means you can choose a building from a specific mod to replace this building or floor. The **Advanced Options** allow you to choose rotation and material. Note that selection may directly overwrite other buildings.

![Mod Report Replace Page](ModReportReplace)

This function is intended to help blueprint creators reduce mod dependencies for their blueprints.
