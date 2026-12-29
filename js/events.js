/**
 * Mysterious Environmental Events & Non-Graphic Horror Encounters
 * Periodically triggers eerie sky-dock phenomena: distant leviathan shadows,
 * sudden lantern flickers, and poetic bottom-screen encounter whispers.
 */
class MysteryEvents {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    this.cooldown = 12;
    this.activeEvent = null;
    this.eventTimer = 0;
    this.caption = '';
    this.captionAlpha = 0;

    // Distant shadow entity
    this.shadowX = -320;
    this.shadowY = 140;

    this.eventPool = [
      {
        id: 'leviathan',
        duration: 5.5,
        text: 'Something enormous glides silently behind the clouds...',
      },
      {
        id: 'flicker',
        duration: 3.8,
        text: 'The dock lanterns dim in a sudden, breathless hush...',
      },
      {
        id: 'echo',
        duration: 4.5,
        text: 'A low, ancient hum resonates beneath the wooden planks...',
      },
    ];
  }

  triggerRandom(sound) {
    const pick = this.eventPool[Math.floor(Math.random() * this.eventPool.length)];
    this.activeEvent = pick.id;
    this.eventTimer = pick.duration;
    this.caption = pick.text;
    this.captionAlpha = 1;
    this.shadowX = -320;
    this.shadowY = 90 + Math.random() * 110;
    if (sound) sound.playHorrorStinger();
  }

  update(dt, sound) {
    this.time += dt;

    if (this.activeEvent) {
      this.eventTimer -= dt;
      if (this.activeEvent === 'leviathan') {
        this.shadowX += 240 * dt;
      }
      if (this.eventTimer <= 0) {
        this.activeEvent = null;
        this.cooldown = 16 + Math.random() * 14;
      }
    } else {
      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        this.triggerRandom(sound);
      }
    }

    if (!this.activeEvent && this.captionAlpha > 0) {
      this.captionAlpha = Math.max(0, this.captionAlpha - dt * 0.45);
    }
  }

  render(ctx) {
    // Distant non-graphic shadow silhouette passing across the sky
    if (this.activeEvent === 'leviathan') {
      ctx.save();
      ctx.translate(this.shadowX, this.shadowY);
      ctx.fillStyle = 'rgba(10, 14, 30, 0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 175, 42, -0.05, 0, Math.PI * 2);
      ctx.fill();
      // Faint mysterious eye-glow
      ctx.fillStyle = 'rgba(138, 247, 234, 0.45)';
      ctx.beginPath();
      ctx.arc(118, -6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Sudden eerie lantern flicker overlay
    if (this.activeEvent === 'flicker') {
      const flicker = Math.abs(Math.sin(this.time * 18)) * 0.24;
      ctx.fillStyle = `rgba(6, 8, 18, ${flicker})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Whispered encounter caption
    if (this.captionAlpha > 0 && this.caption) {
      ctx.save();
      ctx.font = 'italic 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = `rgba(224, 232, 248, ${this.captionAlpha * 0.9})`;
      ctx.fillText(this.caption, this.width / 2, this.height - 18);
      ctx.restore();
    }
  }
}
