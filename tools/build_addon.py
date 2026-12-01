#!/usr/bin/env python3
"""Build the Skybound Battle Items Bedrock .mcaddon.

Requires: Pillow (python -m pip install pillow)
Run: python tools/build_addon.py
"""
from pathlib import Path
import json
import shutil
import zipfile
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "build"
DIST = ROOT / "dist"
BP = WORK / "Skybound_BP"
RP = WORK / "Skybound_RP"

ITEMS = {
    "skybreaker": ("Skybreaker - HIT a target to launch it", "Hit a target to launch it and give it 10 seconds of Slow Falling.", "hit"),
    "blink_dagger": ("Blink Dagger - USE to blink forward", "Use the item to teleport a short distance in the direction you look.", "use"),
    "gravity_hammer": ("Gravity Hammer - HIT to lift a target", "Hit a target to send it upward.", "hit"),
    "wind_katana": ("Wind Katana - HIT to gust-push", "Hit a target to push it backward with a gust.", "hit"),
    "thunder_sword": ("Thunder Sword - HIT to zap and slow", "Hit a target to briefly slow it and create electric sparks.", "hit"),
    "void_staff": ("Void Staff - USE to float nearby mobs", "Use the item to briefly lift nearby non-player mobs.", "use"),
}

PALETTES = {
    "skybreaker": ("#241a3a", "#7650a8", "#b98aff", "#f0e2ff"),
    "blink_dagger": ("#10283f", "#167b9f", "#42d4ff", "#ddfbff"),
    "gravity_hammer": ("#342419", "#96602a", "#dca544", "#fff0b3"),
    "wind_katana": ("#17372f", "#347c67", "#79d2ac", "#e5fff4"),
    "thunder_sword": ("#272247", "#5c53bd", "#f3d34d", "#fff7bd"),
    "void_staff": ("#20152f", "#583781", "#a15fe0", "#efd1ff"),
}

def draw_icon(kind, palette, path):
    dark, mid, main, shine = palette
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if kind == "skybreaker":
        d.rectangle((14, 13, 17, 29), fill=dark)
        d.rectangle((15, 14, 16, 27), fill=mid)
        d.rectangle((11, 25, 20, 28), fill=dark)
        d.rectangle((12, 26, 19, 27), fill=main)
        d.polygon([(5,4),(10,2),(22,2),(27,6),(27,13),(22,17),(10,17),(5,13)], fill=dark)
        d.polygon([(7,5),(11,4),(22,4),(25,7),(25,12),(21,15),(11,15),(7,12)], fill=main)
        d.rectangle((10,6,20,9), fill=shine)
        d.rectangle((8,10,12,12), fill=mid)
        d.point((23,8), fill=shine)
    elif kind == "blink_dagger":
        d.polygon([(24,2),(28,5),(13,24),(9,28),(5,29),(7,24),(11,20)], fill=dark)
        d.polygon([(24,4),(26,6),(12,22),(10,24),(9,24),(11,21)], fill=main)
        d.line((22,5,12,17), fill=shine, width=2)
        d.polygon([(7,21),(13,25),(10,30),(4,27)], fill=dark)
        d.rectangle((7,23,11,25), fill=mid)
        for x,y in [(26,12),(29,8),(21,2),(3,14)]:
            d.point((x,y), fill=shine)
    elif kind == "gravity_hammer":
        d.rectangle((14,12,18,29), fill=dark)
        d.rectangle((15,14,17,27), fill=mid)
        d.rectangle((11,25,21,28), fill=dark)
        d.rectangle((12,26,20,27), fill=main)
        d.rectangle((5,4,27,14), fill=dark)
        d.rectangle((7,2,25,15), fill=mid)
        d.rectangle((9,4,23,12), fill=main)
        d.rectangle((11,5,20,8), fill=shine)
    elif kind == "wind_katana":
        d.polygon([(3,25),(7,22),(25,3),(29,3),(29,7),(10,26),(6,29)], fill=dark)
        d.polygon([(6,24),(24,5),(27,5),(9,26)], fill=main)
        d.line((9,22,23,8), fill=shine, width=2)
        d.polygon([(4,21),(11,27),(8,30),(2,24)], fill=dark)
        d.rectangle((5,23,9,26), fill=mid)
        d.line((3,7,11,5), fill=shine)
        d.line((2,11,8,9), fill=main)
    elif kind == "thunder_sword":
        d.polygon([(23,2),(27,5),(16,17),(21,20),(8,30),(11,20),(5,17)], fill=dark)
        d.polygon([(22,5),(24,6),(14,17),(18,19),(10,26),(13,18),(8,16)], fill=main)
        d.line((21,5,13,15), fill=shine, width=2)
        d.polygon([(5,17),(12,18),(10,22),(3,20)], fill=dark)
        d.rectangle((7,18,11,20), fill=mid)
    else:
        d.rectangle((14,8,18,29), fill=dark)
        d.rectangle((15,10,17,27), fill=mid)
        d.rectangle((12,25,20,28), fill=dark)
        d.rectangle((13,26,19,27), fill=main)
        d.ellipse((5,1,27,17), fill=dark)
        d.ellipse((7,2,25,15), fill=mid)
        d.ellipse((10,4,22,13), fill=main)
        d.ellipse((13,6,19,11), fill=shine)
        d.ellipse((15,8,17,10), fill=dark)
        d.point((4,8), fill=shine)
        d.point((28,5), fill=main)
    im.save(path)

SCRIPT = r"""import { world, EquipmentSlot } from "@minecraft/server";

const HIT_ITEMS = {
  "skybound:skybreaker": "skybreaker",
  "skybound:gravity_hammer": "gravity",
  "skybound:wind_katana": "wind",
  "skybound:thunder_sword": "thunder"
};

function heldType(player) {
  try {
    const eq = player.getComponent("minecraft:equippable");
    return eq?.getEquipment(EquipmentSlot.Mainhand)?.typeId ?? "";
  } catch {
    return "";
  }
}

function horizontalDirection(player) {
  const view = player.getViewDirection();
  const length = Math.hypot(view.x, view.z) || 1;
  return { x: view.x / length, z: view.z / length };
}

world.afterEvents.entityHitEntity.subscribe((event) => {
  const attacker = event.damagingEntity;
  const target = event.hitEntity;
  if (!attacker || attacker.typeId !== "minecraft:player" || !target?.isValid) return;

  const kind = HIT_ITEMS[heldType(attacker)];
  if (!kind) return;
  const direction = horizontalDirection(attacker);

  try {
    if (kind === "skybreaker") {
      // Only the struck entity is launched; the wielder is not affected.
      target.applyImpulse({
        x: direction.x * 0.95,
        y: 2.25,
        z: direction.z * 0.95
      });
      target.addEffect("slow_falling", 200, { amplifier: 0, showParticles: true });
      target.dimension.spawnParticle("minecraft:critical_hit_emitter", target.location);
    } else if (kind === "gravity") {
      target.applyImpulse({
        x: direction.x * 0.28,
        y: 1.25,
        z: direction.z * 0.28
      });
      target.addEffect("levitation", 30, { amplifier: 0, showParticles: true });
    } else if (kind === "wind") {
      target.applyImpulse({
        x: direction.x * 1.45,
        y: 0.38,
        z: direction.z * 1.45
      });
      target.dimension.spawnParticle("minecraft:basic_wind_particle", target.location);
    } else if (kind === "thunder") {
      target.addEffect("slowness", 35, { amplifier: 1, showParticles: true });
      target.dimension.spawnParticle("minecraft:electric_spark_particle", target.location);
      target.dimension.spawnParticle("minecraft:critical_hit_emitter", target.location);
    }
  } catch (error) {
    console.warn("Skybound hit ability failed: " + error);
  }
});

world.afterEvents.itemUse.subscribe((event) => {
  const player = event.source;
  if (!player || player.typeId !== "minecraft:player") return;
  const itemType = event.itemStack?.typeId;

  if (itemType === "skybound:blink_dagger") {
    const view = player.getViewDirection();
    const start = player.location;
    const distances = [5, 4, 3, 2];
    for (const distance of distances) {
      const destination = {
        x: start.x + view.x * distance,
        y: start.y + Math.max(-0.5, Math.min(0.5, view.y * distance)),
        z: start.z + view.z * distance
      };
      try {
        player.teleport(destination, {
          dimension: player.dimension,
          checkForBlocks: true
        });
        player.dimension.spawnParticle("minecraft:portal", start);
        player.dimension.spawnParticle("minecraft:portal", destination);
        break;
      } catch {}
    }
  } else if (itemType === "skybound:void_staff") {
    const location = player.location;
    const nearby = player.dimension.getEntities({ location, maxDistance: 5 });
    for (const entity of nearby) {
      if (entity.id === player.id || entity.typeId === "minecraft:player") continue;
      try {
        entity.addEffect("levitation", 50, { amplifier: 0, showParticles: true });
      } catch {}
    }
    player.dimension.spawnParticle("minecraft:portal", location);
  }
});
"""

def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf-8")

def build():
    if WORK.exists():
        shutil.rmtree(WORK)
    if DIST.exists():
        shutil.rmtree(DIST)
    (BP / "items").mkdir(parents=True)
    (BP / "scripts").mkdir(parents=True)
    (RP / "textures" / "items").mkdir(parents=True)

    bp_uuid = "7f6a9f34-2a11-4b8b-9f18-8e0c8d0a1b21"
    rp_uuid = "7f6a9f34-2a11-4b8b-9f18-8e0c8d0a1b23"
    write_json(BP / "manifest.json", {
        "format_version": 2,
        "header": {"name": "Skybound Battle Items BP", "description": "Custom battle and movement items.", "uuid": bp_uuid, "version": [1,0,1], "min_engine_version": [1,21,80]},
        "modules": [
            {"type": "data", "uuid": "7f6a9f34-2a11-4b8b-9f18-8e0c8d0a1b22", "version": [1,0,1]},
            {"type": "script", "language": "javascript", "uuid": "7f6a9f34-2a11-4b8b-9f18-8e0c8d0a1b25", "version": [1,0,1], "entry": "scripts/main.js"}
        ],
        "dependencies": [
            {"uuid": rp_uuid, "version": [1,0,1]},
            {"module_name": "@minecraft/server", "version": "2.0.0"}
        ]
    })
    write_json(RP / "manifest.json", {
        "format_version": 2,
        "header": {"name": "Skybound Battle Items RP", "description": "Custom pixel-art weapon textures.", "uuid": rp_uuid, "version": [1,0,1], "min_engine_version": [1,21,80]},
        "modules": [{"type": "resources", "uuid": "7f6a9f34-2a11-4b8b-9f18-8e0c8d0a1b24", "version": [1,0,1]}]
    })

    atlas = {"resource_pack_name": "skybound_items", "texture_name": "atlas.items", "texture_data": {}}
    for key, (name, description, ability) in ITEMS.items():
        write_json(BP / "items" / (key + ".json"), {
            "format_version": "1.21.80",
            "minecraft:item": {
                "description": {"identifier": "skybound:" + key, "menu_category": {"category": "equipment"}},
                "components": {
                    "minecraft:display_name": {"value": name},
                    "minecraft:icon": {"textures": {"default": key}},
                    "minecraft:max_stack_size": 1,
                    "minecraft:hand_equipped": True,
                    "minecraft:glint": True,
                    "minecraft:use_modifiers": {"use_duration": 0.1, "movement_modifier": 1.0}
                }
            }
        })
        atlas["texture_data"][key] = {"textures": "textures/items/" + key}
        draw_icon(key, PALETTES[key], RP / "textures" / "items" / (key + ".png"))

    write_json(RP / "textures" / "item_texture.json", atlas)
    (BP / "scripts" / "main.js").write_text(SCRIPT, encoding="utf-8")
    for folder, color in ((BP, (70, 45, 110, 255)), (RP, (30, 75, 100, 255))):
        icon = Image.new("RGBA", (64,64), color)
        draw = ImageDraw.Draw(icon)
        draw.polygon([(12,48),(22,38),(42,18),(50,10),(56,16),(48,24),(28,44),(18,54)], fill=(225,210,255,255))
        draw.rectangle((10,46,24,54), fill=(150,120,210,255))
        icon.save(folder / "pack_icon.png")

    DIST.mkdir(parents=True)
    output = DIST / "Skybound_Battle_Items.mcaddon"
    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as archive:
        for folder in (BP, RP):
            for file in folder.rglob("*"):
                if file.is_file():
                    archive.write(file, file.relative_to(WORK))
    print("Built:", output)

if __name__ == "__main__":
    build()
