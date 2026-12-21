function drawGoldFrame(ctx) {
  ctx.save();
  const foil = ctx.createLinearGradient(0, 0, 1500, 1050);
  foil.addColorStop(0, "#99611b");
  foil.addColorStop(.18, "#f6d980");
  foil.addColorStop(.36, "#ba812b");
  foil.addColorStop(.52, "#ffe69a");
  foil.addColorStop(.73, "#ab7021");
  foil.addColorStop(.9, "#f2ce72");
  foil.addColorStop(1, "#93601e");
  ctx.strokeStyle = "#956421";
  ctx.lineWidth = 12;
  ctx.strokeRect(36, 36, 1428, 978);
  ctx.strokeStyle = foil;
  ctx.lineWidth = 9;
  ctx.strokeRect(36, 36, 1428, 978);

  // Reflect the same stepped ornament into each corner.
  for (const [x, y] of [[0, 0], [1500, 0], [0, 1050], [1500, 1050]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(x ? -1 : 1, y ? -1 : 1);
    ctx.strokeStyle = "#b28232";
    ctx.lineWidth = 2.5;
    ctx.stroke(new Path2D("M68 174 V105 H105 V68 H174 M68 141 L141 68"));
    ctx.restore();
  }
  ctx.restore();
}

export async function renderCertificate({ student, course }) {
  await Promise.all([
    document.fonts.load('700 48px "Space Grotesk"'),
    document.fonts.load('700 32px Manrope'),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 3000;
  canvas.height = 2100;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  const wine = "#892844";
  const ink = "#291821";
  const gold = "#ae824b";
  const paper = "#fff9f1";
  ctx.fillStyle = wine;
  ctx.fillRect(0, 0, 1500, 1050);
  ctx.fillStyle = paper;
  ctx.fillRect(24, 24, 1452, 1002);
  drawGoldFrame(ctx);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(50, 50, 1400, 950);
  ctx.strokeRect(58, 58, 1384, 934);
  ctx.textAlign = "center";

  function label(text, y, font, color) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(text, 750, y);
  }

  function field(text, center, size, family, color) {
    ctx.font = `700 ${size}px ${family}`;
    const lines = [];
    let line = "";
    for (const word of text.split(/\s+/)) {
      const candidate = line ? line + " " + word : word;
      if (line && ctx.measureText(candidate).width > 1210) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    lines.push(line);
    const spacing = Math.min(size * 1.15, 166 / lines.length);
    ctx.font = `700 ${Math.min(size, spacing / 1.1)}px ${family}`;
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    lines.forEach((value, index) => {
      ctx.fillText(value, 750, center + (index - (lines.length - 1) / 2) * spacing, 1210);
    });
    ctx.textBaseline = "alphabetic";
  }

  ctx.save();
  ctx.translate(585, 113);
  ctx.fillStyle = wine;
  ctx.beginPath();
  ctx.roundRect(0, 0, 68, 68, 14);
  ctx.fill();
  ctx.translate(10, 10);
  ctx.scale(2, 2);
  ctx.strokeStyle = paper;
  ctx.lineCap = "round";
  ctx.lineWidth = 1.65;
  ctx.stroke(new Path2D("M3 8V3h5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5 M12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4"));
  ctx.restore();
  ctx.fillStyle = ink;
  ctx.font = '700 49px "Space Grotesk"';
  ctx.fillText("TRENEDU.", 795, 164);
  label("Certificate of Completion", 305, "76px Georgia, serif", ink);
  label("P R E S E N T E D   T O", 387, "700 21px Manrope", wine);
  field(student, 498, 84, "Georgia, serif", wine);
  ctx.fillStyle = gold;
  ctx.fillRect(425, 598, 650, 2);
  label("for successfully completing the course", 660, "italic 34px Georgia, serif", ink);
  field(course, 762, 54, '"Space Grotesk", sans-serif', ink);
  label("T R E N E D U    •    C R E A T I V E   A C A D E M Y", 931, "700 20px Manrope", wine);
  return canvas.toDataURL("image/png");
}
