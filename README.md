# Skybound Battle Items (Bedrock)

A Minecraft Bedrock add-on project with custom weapons, textures, and scripted abilities.

## Weapons

- **Skybreaker** — on a successful hit, launches the entity struck upward, applies 10 seconds of Slow Falling, and adds a controlled horizontal push. The attacker is not launched.
- **Blink Dagger** — teleports its user a short distance in the direction they are looking.
- **Gravity Hammer** — gives the entity struck a short upward lift.
- **Wind Katana** — gives the entity struck a stronger horizontal gust.
- **Thunder Sword** — adds a brief slowing effect and electric particles to the entity struck.
- **Void Staff** — briefly lifts nearby non-player mobs.

## Build

Run:

```bash
python tools/build_addon.py
```

This generates `dist/Skybound_Battle_Items.mcaddon`. The build script uses Pillow to draw the item textures:

```bash
python -m pip install pillow
```

## Install

1. Open the generated `.mcaddon` with Minecraft Bedrock.
2. Activate both the Skybound behavior pack and resource pack in world settings.
3. Enable the scripting/creator experiment if your Bedrock version requests it.
4. Test in a copy of your world first.

## Compatibility

Targets Bedrock 1.21.80+ and `@minecraft/server` 2.0.0. Minecraft's item schemas and scripting API can change between releases; this project has not been tested in every Bedrock version.

## Notes

- Hit effects are applied to the **target that was hit**, including player targets, not the attacker.
- Knockback is deliberately tuned for battle arenas: a strong vertical launch with a more moderate horizontal push.
- No real-world weapons or actions are represented; these are fictional in-game items.
