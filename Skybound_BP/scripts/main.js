import { world, EquipmentSlot } from "@minecraft/server";

const HIT_ITEMS = {
  "skybound:skybreaker": "skybreaker",
  "skybound:gravity_hammer": "gravity",
  "skybound:wind_katana": "wind",
  "skybound:thunder_sword": "thunder"
};

function getHeldItem(player) {
  try {
    return player.getComponent("minecraft:equippable")
      ?.getEquipment(EquipmentSlot.Mainhand)?.typeId ?? "";
  } catch {
    return "";
  }
}

function getHorizontalDirection(player) {
  const view = player.getViewDirection();
  const length = Math.hypot(view.x, view.z) || 1;
  return { x: view.x / length, z: view.z / length };
}

world.afterEvents.entityHitEntity.subscribe((event) => {
  const attacker = event.damagingEntity;
  const target = event.hitEntity;
  if (!attacker || attacker.typeId !== "minecraft:player" || !target?.isValid) return;

  const ability = HIT_ITEMS[getHeldItem(attacker)];
  if (!ability) return;

  const direction = getHorizontalDirection(attacker);
  try {
    if (ability === "skybreaker") {
      target.applyImpulse({
        x: direction.x * 0.95,
        y: 2.25,
        z: direction.z * 0.95
      });
      target.addEffect("slow_falling", 200, { amplifier: 0, showParticles: true });
      target.dimension.spawnParticle("minecraft:critical_hit_emitter", target.location);
    } else if (ability === "gravity") {
      target.applyImpulse({
        x: direction.x * 0.28,
        y: 1.25,
        z: direction.z * 0.28
      });
      target.addEffect("levitation", 30, { amplifier: 0, showParticles: true });
    } else if (ability === "wind") {
      target.applyImpulse({
        x: direction.x * 1.45,
        y: 0.38,
        z: direction.z * 1.45
      });
      target.dimension.spawnParticle("minecraft:basic_wind_particle", target.location);
    } else if (ability === "thunder") {
      target.addEffect("slowness", 35, { amplifier: 1, showParticles: true });
      target.dimension.spawnParticle("minecraft:electric_spark_particle", target.location);
    }
  } catch (error) {
    console.warn("Skybound weapon ability failed: " + error);
  }
});

world.afterEvents.itemUse.subscribe((event) => {
  const player = event.source;
  if (!player || player.typeId !== "minecraft:player") return;

  const itemId = event.itemStack?.typeId;
  if (itemId === "skybound:blink_dagger") {
    const view = player.getViewDirection();
    const start = player.location;

    for (const distance of [5, 4, 3, 2]) {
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
  }

  if (itemId === "skybound:void_staff") {
    const nearby = player.dimension.getEntities({
      location: player.location,
      maxDistance: 5
    });
    for (const entity of nearby) {
      if (entity.id === player.id || entity.typeId === "minecraft:player") continue;
      try {
        entity.addEffect("levitation", 50, { amplifier: 0, showParticles: true });
      } catch {}
    }
    player.dimension.spawnParticle("minecraft:portal", player.location);
  }
});
