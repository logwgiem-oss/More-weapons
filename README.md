# Skybound Battle Items

This repository contains the **native Minecraft Bedrock add-on source files**.

## Folder layout

- `Skybound_BP/` — behavior pack manifest, item JSON definitions, and JavaScript abilities.
- `Skybound_RP/` — resource pack manifest and item texture atlas.

## Weapons

| Item | How to use |
|---|---|
| Skybreaker | Hit a target to launch it and give it 10 seconds of Slow Falling. |
| Blink Dagger | Use the item to teleport forward in the direction you are looking. |
| Gravity Hammer | Hit a target to lift it. |
| Wind Katana | Hit a target to push it back. |
| Thunder Sword | Hit a target to briefly slow it. |
| Void Staff | Use the item to briefly lift nearby non-player mobs. |

## Import

The behavior pack and resource pack are separate folders. Package each as a `.mcpack`, or package both together as a `.mcaddon`.

Requires Minecraft Bedrock 1.21.80 or later and the Script API dependency in the behavior pack manifest.

**Texture note:** The resource pack defines all six item texture identifiers. Add the matching PNG files under `Skybound_RP/textures/items/` to provide the custom artwork.
