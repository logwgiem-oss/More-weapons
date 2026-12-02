import { world, system, EquipmentSlot } from "@minecraft/server";

const HIT_ITEMS = {
  "skybound:skybreaker": "skybreaker",
  "skybound:gravity_hammer": "gravity",
  "skybound:wind_katana": "wind",
  "skybound:thunder_sword": "thunder"
};

const CUSTOM_DEATH_MESSAGE_KEYS = {
  "skybound:skybreaker": [
    "death.skybound.skybreaker.1", "death.skybound.skybreaker.2",
    "death.skybound.skybreaker.3", "death.skybound.skybreaker.4"
  ],
  "skybound:blink_dagger": [
    "death.skybound.blink_dagger.1", "death.skybound.blink_dagger.2",
    "death.skybound.blink_dagger.3", "death.skybound.blink_dagger.4"
  ],
  "skybound:gravity_hammer": [
    "death.skybound.gravity_hammer.1", "death.skybound.gravity_hammer.2",
    "death.skybound.gravity_hammer.3", "death.skybound.gravity_hammer.4"
  ],
  "skybound:wind_katana": [
    "death.skybound.wind_katana.1", "death.skybound.wind_katana.2",
    "death.skybound.wind_katana.3", "death.skybound.wind_katana.4"
  ],
  "skybound:thunder_sword": [
    "death.skybound.thunder_sword.1", "death.skybound.thunder_sword.2",
    "death.skybound.thunder_sword.3", "death.skybound.thunder_sword.4"
  ],
  "skybound:void_staff": [
    "death.skybound.void_staff.1", "death.skybound.void_staff.2",
    "death.skybound.void_staff.3", "death.skybound.void_staff.4"
  ]
};

// Remember the last Skybound item used against a player so knockback,
// levitation and other delayed damage can still receive the right message.
const recentSkyboundHits = new Map();

function rememberSkyboundHit(victim, attacker, itemId) {
  if (!victim || !attacker || attacker.typeId !== "minecraft:player") return;
  if (!CUSTOM_DEATH_MESSAGE_KEYS[itemId]) return;

  const record = { attackerId: attacker.id, itemId };
  recentSkyboundHits.set(victim.id, record);
  system.runTimeout(() => {
    if (recentSkyboundHits.get(victim.id) === record) {
      recentSkyboundHits.delete(victim.id);
    }
  }, 200);
}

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

// A lightweight expanding-looking ring made from evenly spaced particles.
function spawnRing(dimension, center, particle, radius, count = 24, yOffset = 0.15) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const point = {
      x: center.x + Math.cos(angle) * radius,
      y: center.y + yOffset,
      z: center.z + Math.sin(angle) * radius
    };
    try {
      dimension.spawnParticle(particle, point);
    } catch {}
  }
}

function spawnExpandingRing(dimension, center, particle, startRadius, endRadius, steps = 5, count = 24, yOffset = 0.12) {
  for (let step = 0; step < steps; step++) {
    const radius = startRadius + ((endRadius - startRadius) * step) / Math.max(1, steps - 1);
    system.runTimeout(() => {
      spawnRing(dimension, center, particle, radius, count, yOffset);
    }, step * 2);
  }
}

function spawnBurst(dimension, center, particle, count = 8, spread = 0.65) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const point = {
      x: center.x + Math.cos(angle) * spread,
      y: center.y + 0.35 + (i % 3) * 0.22,
      z: center.z + Math.sin(angle) * spread
    };
    try {
      dimension.spawnParticle(particle, point);
    } catch {}
  }
}

world.afterEvents.entityHitEntity.subscribe((event) => {
  const attacker = event.damagingEntity;
  const target = event.hitEntity;
  if (!attacker || attacker.typeId !== "minecraft:player" || !target?.isValid) return;

  const heldItemId = getHeldItem(attacker);
  rememberSkyboundHit(target, attacker, heldItemId);

  const ability = HIT_ITEMS[heldItemId];
  if (!ability) return;

  const direction = getHorizontalDirection(attacker);
  const dimension = target.dimension;
  const location = target.location;

  try {
    if (ability === "skybreaker") {
      target.applyImpulse({
        x: direction.x * 0.22,
        y: 5.5,
        z: direction.z * 0.22
      });
      target.addEffect("slow_falling", 200, { amplifier: 0, showParticles: true });
      // A vertical trail makes the huge launch easy to see without a ground ring.
      for (let i = 0; i < 5; i++) {
        try {
          dimension.spawnParticle("minecraft:critical_hit_emitter", {
            x: location.x,
            y: location.y + i * 0.55,
            z: location.z
          });
        } catch {}
      }
    } else if (ability === "gravity") {
      target.applyImpulse({
        x: direction.x * 0.28,
        y: 1.25,
        z: direction.z * 0.28
      });
      target.addEffect("levitation", 30, { amplifier: 0, showParticles: true });
      // Hammer shockwave: two concentric ground-level rings.
      spawnExpandingRing(dimension, location, "minecraft:basic_smoke_particle", 0.65, 3.0, 6, 28, 0.08);
      spawnExpandingRing(dimension, location, "minecraft:critical_hit_emitter", 1.0, 2.5, 5, 28, 0.18);
      spawnBurst(dimension, location, "minecraft:basic_smoke_particle", 10, 0.55);
    } else if (ability === "wind") {
      target.applyImpulse({
        x: direction.x * 1.45,
        y: 0.38,
        z: direction.z * 1.45
      });
      // A curved gust trail follows the direction of the slash.
      for (let i = 0; i < 7; i++) {
        const side = (i - 3) * 0.28;
        const point = {
          x: location.x - direction.x * 0.35 + -direction.z * side,
          y: location.y + 0.25 + Math.sin(i * 0.55) * 0.35,
          z: location.z - direction.z * 0.35 + direction.x * side
        };
        try {
          dimension.spawnParticle("minecraft:basic_wind_particle", point);
        } catch {}
      }
    } else if (ability === "thunder") {
      target.addEffect("slowness", 35, { amplifier: 1, showParticles: true });
      spawnBurst(dimension, location, "minecraft:electric_spark_particle", 12, 0.7);
      try {
        dimension.spawnParticle("minecraft:electric_spark_particle", {
          x: location.x, y: location.y + 1.0, z: location.z
        });
      } catch {}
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
        // Portal burst and twin rings mark the departure and arrival points.
        spawnRing(player.dimension, start, "minecraft:portal", 0.8, 20, 0.5);
        spawnRing(player.dimension, destination, "minecraft:portal", 0.8, 20, 0.5);
        spawnBurst(player.dimension, destination, "minecraft:enchanting_table_particle", 10, 0.45);
        break;
      } catch {}
    }
  }

  if (itemId === "skybound:void_staff") {
    const center = player.location;
    const nearby = player.dimension.getEntities({
      location: center,
      maxDistance: 5
    });
    for (const entity of nearby) {
      if (entity.id === player.id || entity.typeId === "minecraft:player") continue;
      try {
        entity.addEffect("levitation", 50, { amplifier: 0, showParticles: true });
        rememberSkyboundHit(entity, player, "skybound:void_staff");
        spawnBurst(player.dimension, entity.location, "minecraft:portal", 6, 0.4);
      } catch {}
    }
    // A dark-magic pulse spreads out from the caster.
    spawnExpandingRing(player.dimension, center, "minecraft:portal", 0.5, 3.2, 6, 28, 0.2);
    spawnExpandingRing(player.dimension, center, "minecraft:enchanting_table_particle", 1.0, 2.8, 5, 32, 0.65);
  }
});


// Additional Skybound death messages. These are sent alongside, not instead
// of, Minecraft's built-in death messages.
world.afterEvents.entityDie.subscribe((event) => {
  const victim = event.deadEntity;
  if (!victim || victim.typeId !== "minecraft:player") return;

  let record = recentSkyboundHits.get(victim.id);
  recentSkyboundHits.delete(victim.id);

  const directKiller = event.damageSource?.damagingEntity;
  if (!record && directKiller?.typeId === "minecraft:player") {
    const heldItemId = getHeldItem(directKiller);
    if (CUSTOM_DEATH_MESSAGE_KEYS[heldItemId]) {
      record = { attackerId: directKiller.id, itemId: heldItemId };
    }
  }

  if (!record) return;
  const messageKeys = CUSTOM_DEATH_MESSAGE_KEYS[record.itemId];
  if (!messageKeys?.length) return;
  const messageKey = messageKeys[Math.floor(Math.random() * messageKeys.length)];

  const killer = world.getAllPlayers().find((player) => player.id === record.attackerId);
  const victimName = victim.nameTag || victim.name;
  const killerName = killer?.nameTag || killer?.name || "Unknown";

  world.sendMessage({
    translate: messageKey,
    with: [victimName, killerName]
  });
});
