# Whole-map export and recovery

A whole-map export lets you rebuild a colony in a new save or carry selected map contents out of a troubled save. It creates a **pink-badged** blueprint with the map dimensions and the contents selected for export. Game saves still hold quest progress, off-map pawns, and mod runtime state. The screenshots show the Chinese game interface.

## Export the entire map

1. Open the blueprint export window on the map you want to keep. Set the export area to **Whole Map Export**.
2. Enable **Filter export contents after selection** if you want to choose exactly what to keep. The contents and mod filters open after you select the screenshot area.
3. Select a useful area for the preview. **The screenshot controls the preview only. The export still covers the entire map.**
4. If filtering is enabled, review entries such as characters, animals, terrain, bills, storage settings, and completed research. Confirm the export and look for the pink badge in the local library.

![Whole-map export selected in the export area menu](images/whole-map/export-mode.jpg)

Characters and animals require **Character Editor**. Workbench bills and storage settings rely on **Save Storage Settings**. See the [blueprint export guide](#/tutorial/export) for content filters and badge rules.

## Generate the target map

> **Generating the target map replaces the current map and its existing pawns.** Make a separate game save first, and verify that you are on a surface player settlement you can replace.

1. Enable Development mode in the game options and turn on **God mode**.
2. Open the pink-badged blueprint from the library. Check the mods and DLC available in the target save. If needed, complete the [mod setup steps](#/tutorial/remote-library) first.
3. Start placement and choose **Generate Target Map**. Review the map dimensions and replacement notice, then confirm.
4. Let the game finish generating the map and importing the contents, then check the result in game.

![Confirmation dialog before replacing the current map](images/whole-map/replace-map-confirmation.jpg)

![Example colony rebuilt from a whole-map blueprint](images/whole-map/restored-colony.jpg)

## Check what was restored

Review the categories you actually exported:

- **Base and terrain.** Check mountains, terrain, and the main building layout.
- **Characters and animals.** Check colonists, tame animals, and mechanitor links. Review work priorities, schedules, and allowed areas in the relevant tabs.
- **Research and DLC.** Check completed base-game and mod research. The target save may need to unlock the Anomaly monolith before its research is accessible.
- **Settings.** Open workbenches and storage to check production bills, storage filters, and storage zones.

![Restored schedules and allowed areas](images/whole-map/restored-schedule.jpg)

![Example of restored completed research](images/whole-map/restored-research.jpg)

![Restored workbench bills](images/whole-map/restored-bills.jpg)

If something is missing, check whether you included that category at export, whether its dependency is active in the target save, and whether the placement summary reported any pawns it could not restore.
