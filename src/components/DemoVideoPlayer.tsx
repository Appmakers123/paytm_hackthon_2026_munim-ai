import {
  Captions,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { HERO_STOREFRONT_IMAGE } from '../data/merchants';

const TOTAL_DURATION_SEC = 90;
const CANVAS_W = 1280;
const CANVAS_H = 720;

interface SceneMeta {
  index: number;
  startSec: number;
  endSec: number;
  label: string;
  title: string;
  narration: string;
  caption: string;
}

const SCENES: SceneMeta[] = [
  {
    index: 0,
    startSec: 0,
    endSec: 15,
    label: '0:00 – 0:15',
    title: 'Intro & Problem',
    narration:
      'Every growing Indian supermarket and modern retail store, like Apna Bazaar, manages multi-lane UPI QR, POS settlements, supplier invoices, and seasonal loans across separate tools. This is Munim AI — an AI business partner for digitally savvy Indian merchants built across all three Paytm Build for India tracks.',
    caption:
      'Modern supermarkets manage UPI, POS, bills & seasonal loans separately. Meet Munim AI.',
  },
  {
    index: 1,
    startSec: 15,
    endSec: 30,
    label: '0:15 – 0:30',
    title: 'Multi-Store Overview',
    narration:
      "Here is Apna Bazaar Supermart in Dadar West, Mumbai: today's collections, seven-day UPI and Soundbox velocity, pending B2B credit, and GST estimate. Switch to FreshBasket Daily Market in Bengaluru or RPM Electronics in Delhi and every KPI and AI prompt adapts live.",
    caption:
      'Live multi-store switching across Mumbai, Bengaluru & Delhi — every KPI updates instantly.',
  },
  {
    index: 2,
    startSec: 30,
    endSec: 45,
    label: '0:30 – 0:45',
    title: 'Multimodal Bill Scan + Ledger',
    narration:
      'Click Scan Bill, try the sample invoice, extract structured line items and GST with AI, and save directly to the live ledger so collections and GST estimates update immediately.',
    caption:
      'Scan Bill extracts vendor, line items & GST automatically and saves straight to the Live Ledger.',
  },
  {
    index: 3,
    startSec: 45,
    endSec: 60,
    label: '0:45 – 1:00',
    title: 'Track 3 · Autonomous AI Teammates',
    narration:
      'In AI Teammates, switch drafts to Hinglish, run a fresh agent scan, review or edit the drafted WhatsApp udhaar nudge, and click Approve and Execute in one tap.',
    caption:
      'Track 3: Fresh agent scan drafts Hinglish WhatsApp reminders ready for one-click approval.',
  },
  {
    index: 4,
    startSec: 60,
    endSec: 75,
    label: '1:00 – 1:15',
    title: 'Track 2 · Financial Journeys',
    narration:
      'In Capital and Cover, drag the Daily UPI Auto-Deduct slider to preview liquid take-home cashflow, then click Explain My Eligibility for plain-language credit and shop micro-insurance advice.',
    caption:
      'Track 2: Daily UPI auto-deduct slider + plain-language eligibility and shop micro-insurance.',
  },
  {
    index: 5,
    startSec: 75,
    endSec: 90,
    label: '1:15 – 1:30',
    title: 'Track 1 · Growth Studio & Copilot',
    narration:
      'Finally, open Growth Studio to generate a Hinglish or Marathi WhatsApp reactivation offer, then open Ask Munim for a live answer about overdue udhaar and next best actions.',
    caption:
      'Track 1: Multilingual WhatsApp offers + Ask Munim live copilot grounded in store data.',
  },
];

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line ? `${line} ${words[n]}` : words[n];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = words[n];
      cy += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, cy);
  }
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

function drawChromeHeader(
  ctx: CanvasRenderingContext2D,
  activeView: string,
  merchantLabel: string,
  tGlobal: number,
) {
  // Background frame
  ctx.fillStyle = '#F6F8FB';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Subtle top bar
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CANVAS_W, 60);
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(0, 59, CANVAS_W, 1);

  // Brand mark
  ctx.fillStyle = '#0B2545';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Munim', 36, 38);

  // Breadcrumb
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 16px "DM Sans", system-ui, sans-serif';
  ctx.fillText('/', 122, 37);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 16px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`${merchantLabel}  /  `, 142, 37);
  const offset = ctx.measureText(`${merchantLabel}  /  `).width;

  ctx.fillStyle = '#0B2545';
  ctx.font = '600 16px "DM Sans", system-ui, sans-serif';
  ctx.fillText(activeView, 142 + offset, 37);

  // Right timecode indicator
  ctx.fillStyle = '#0070BA';
  drawRoundedRect(ctx, CANVAS_W - 148, 16, 112, 28, 6);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${formatTime(tGlobal)} / 1:30`, CANVAS_W - 92, 34);
  ctx.textAlign = 'left';
}

function drawCaptionBar(ctx: CanvasRenderingContext2D, caption: string) {
  const barH = 54;
  const barY = CANVAS_H - barH - 22;
  const barW = 940;
  const barX = (CANVAS_W - barW) / 2;

  ctx.save();
  ctx.fillStyle = 'rgba(11, 37, 69, 0.90)';
  drawRoundedRect(ctx, barX, barY, barW, barH, 10);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(caption, CANVAS_W / 2, barY + 33);
  ctx.restore();
}

function drawProgressStrip(ctx: CanvasRenderingContext2D, tGlobal: number) {
  ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
  ctx.fillRect(0, CANVAS_H - 5, CANVAS_W, 5);
  ctx.fillStyle = '#0070BA';
  ctx.fillRect(0, CANVAS_H - 5, CANVAS_W * clamp01(tGlobal / TOTAL_DURATION_SEC), 5);
}

function renderScene(
  ctx: CanvasRenderingContext2D,
  tGlobal: number,
  heroImg: HTMLImageElement | null,
  showCaptions: boolean,
) {
  const sceneIdx = Math.min(5, Math.floor(tGlobal / 15));
  const scene = SCENES[sceneIdx];
  const localT = clamp01((tGlobal - scene.startSec) / 15);

  if (sceneIdx === 0) {
    // SCENE 1: Intro & Problem
    ctx.fillStyle = '#0B2545';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle right-side photo with scrim
    if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
      const scale = 1.04 + localT * 0.04;
      const iw = CANVAS_W * 0.52 * scale;
      const ih = CANVAS_H * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(CANVAS_W * 0.52, 0, CANVAS_W * 0.48, CANVAS_H);
      ctx.clip();
      ctx.drawImage(heroImg, CANVAS_W * 0.52 - (iw - CANVAS_W * 0.48) * 0.5, -(ih - CANVAS_H) * 0.5, iw, ih);
      const grad = ctx.createLinearGradient(CANVAS_W * 0.52, 0, CANVAS_W * 0.78, 0);
      grad.addColorStop(0, '#0B2545');
      grad.addColorStop(1, 'rgba(11, 37, 69, 0.2)');
      ctx.fillStyle = grad;
      ctx.fillRect(CANVAS_W * 0.52, 0, CANVAS_W * 0.48, CANVAS_H);
      ctx.restore();
    }

    const introIn = easeOutCubic(localT / 0.14);
    ctx.save();
    ctx.globalAlpha = introIn;
    ctx.fillStyle = '#7DD3FC';
    ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Paytm Build for India AI Hackathon · Mumbai', 68, 128 - (1 - introIn) * 18);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 64px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Munim AI', 68, 206 - (1 - introIn) * 20);

    ctx.fillStyle = '#E0F2FE';
    ctx.font = '400 22px "DM Sans", system-ui, sans-serif';
    wrapText(
      ctx,
      'One AI business partner for India’s modern supermarkets & digital-first retail — built across all three hackathon tracks.',
      68,
      258,
      540,
      32,
    );
    ctx.restore();

    // Pain point cards emerging smoothly then highlighting unified solution
    const pains = [
      { label: 'UPI QR & Soundbox alerts', sub: 'Tracked in separate app', delay: 0.14 },
      { label: 'Paper Khata & Udhaar', sub: 'Overdue cash goes uncollected', delay: 0.26 },
      { label: 'WhatsApp Supplier Bills', sub: 'Manual GST & stock tracking', delay: 0.38 },
      { label: 'Opaque Loan Terms', sub: 'Hard to gauge daily repayment', delay: 0.50 },
    ];

    pains.forEach((p, idx) => {
      const pAlpha = easeOutCubic((localT - p.delay) / 0.12);
      if (pAlpha <= 0) return;
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px = 68 + col * 276;
      const py = 372 + row * 98 + (1 - pAlpha) * 20;
      ctx.save();
      ctx.globalAlpha = pAlpha;
      ctx.fillStyle = localT > 0.72 ? 'rgba(0, 112, 186, 0.26)' : 'rgba(255, 255, 255, 0.08)';
      ctx.strokeStyle = localT > 0.72 ? '#38BDF8' : 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, px, py, 258, 78, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 16px "DM Sans", system-ui, sans-serif';
      ctx.fillText(p.label, px + 18, py + 32);
      ctx.fillStyle = '#BAE6FD';
      ctx.font = '400 13px "DM Sans", system-ui, sans-serif';
      ctx.fillText(p.sub, px + 18, py + 56);
      ctx.restore();
    });

    if (localT > 0.70) {
      const badgeA = easeOutCubic((localT - 0.70) / 0.12);
      ctx.save();
      ctx.globalAlpha = badgeA;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, 68, 578, 534, 42, 8);
      ctx.fill();
      ctx.fillStyle = '#0B2545';
      ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Unified: Track 1 Growth  ·  Track 2 Credit & Cover  ·  Track 3 AI Teammates', 86, 604);
      ctx.restore();
    }
  } else if (sceneIdx === 1) {
    // SCENE 2: Multi-Merchant Overview
    const profiles = [
      {
        name: 'Apna Bazaar Supermart',
        loc: 'Dadar West, Mumbai · Supermarket',
        today: '₹1,68,450',
        growth: '+12.9% vs yesterday',
        udhaar: '₹1,04,100',
        gst: '₹48,280',
        limit: '₹12L',
        bars: [68, 65, 73, 70, 88, 98, 76],
      },
      {
        name: 'FreshBasket Daily Market',
        loc: 'Koramangala, Bengaluru · Modern Grocery',
        today: '₹94,900',
        growth: '+9.3% vs yesterday',
        udhaar: '₹43,050',
        gst: '₹24,650',
        limit: '₹6.5L',
        bars: [46, 44, 49, 48, 62, 69, 51],
      },
      {
        name: 'RPM Electronics',
        loc: 'Sadar Bazaar, Delhi · Retail',
        today: '₹1,24,600',
        growth: '+13.9% vs yesterday',
        udhaar: '₹63,400',
        gst: '₹42,100',
        limit: '₹8.5L',
        bars: [110, 101, 117, 110, 143, 162, 125],
      },
    ];
    const activePIdx = localT < 0.44 ? 0 : localT < 0.72 ? 1 : 2;
    const activeP = profiles[activePIdx];
    const subT =
      activePIdx === 0
        ? localT / 0.44
        : activePIdx === 1
          ? (localT - 0.44) / 0.28
          : (localT - 0.72) / 0.28;
    const barGrow = easeOutCubic(Math.min(1, subT * 2.2));

    drawChromeHeader(ctx, 'Overview', activeP.name, tGlobal);

    // Merchant switcher indicator pills
    profiles.forEach((p, idx) => {
      const mx = 48 + idx * 290;
      const isSelected = idx === activePIdx;
      ctx.fillStyle = isSelected ? '#0B2545' : '#FFFFFF';
      ctx.strokeStyle = isSelected ? '#0B2545' : '#CBD5E1';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, mx, 88, 272, 46, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isSelected ? '#FFFFFF' : '#334155';
      ctx.font = '600 14px "DM Sans", system-ui, sans-serif';
      ctx.fillText(p.name, mx + 16, 116);
    });

    // Subtitle
    ctx.fillStyle = '#64748B';
    ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
    ctx.fillText(activeP.loc, 48, 166);

    // 4 KPI Cards
    const kpis = [
      { label: "Today's Collections", value: activeP.today, note: activeP.growth, noteColor: '#15803D' },
      { label: 'Pending Udhaar', value: activeP.udhaar, note: 'Active khata balances', noteColor: '#B45309' },
      { label: 'Est. Monthly GST', value: activeP.gst, note: 'Auto-computed from ledger', noteColor: '#64748B' },
      { label: 'Capital Limit', value: activeP.limit, note: 'Pre-qualified via UPI', noteColor: '#0070BA' },
    ];
    kpis.forEach((k, idx) => {
      const kx = 48 + idx * 299;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, kx, 184, 282, 116, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#64748B';
      ctx.font = '500 13px "DM Sans", system-ui, sans-serif';
      ctx.fillText(k.label, kx + 22, 214);
      ctx.fillStyle = '#0B2545';
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillText(k.value, kx + 22, 258);
      ctx.fillStyle = k.noteColor;
      ctx.font = '500 13px "DM Sans", system-ui, sans-serif';
      ctx.fillText(k.note, kx + 22, 283);
    });

    // 7-day stacked bar chart card
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E2E8F0';
    drawRoundedRect(ctx, 48, 324, 1184, 290, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0B2545';
    ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('7-Day UPI QR & Soundbox Collection Velocity', 78, 362);

    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const maxVal = Math.max(...activeP.bars);
    days.forEach((d, idx) => {
      const bx = 110 + idx * 156;
      const fullH = (activeP.bars[idx] / maxVal) * 168 * barGrow;
      const baseY = 564;

      // UPI QR portion
      const h1 = fullH * 0.56;
      const h2 = fullH * 0.30;
      const h3 = fullH * 0.14;
      ctx.fillStyle = '#0B2545';
      ctx.fillRect(bx, baseY - h1, 68, h1);
      ctx.fillStyle = '#0070BA';
      ctx.fillRect(bx, baseY - h1 - h2, 68, h2);
      ctx.fillStyle = '#CBD5E1';
      drawRoundedRect(ctx, bx, baseY - h1 - h2 - h3, 68, h3, 4);
      ctx.fill();

      ctx.fillStyle = '#64748B';
      ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d, bx + 34, 592);
      ctx.textAlign = 'left';
    });
  } else if (sceneIdx === 2) {
    // SCENE 3: Multimodal Bill Scan + Live Ledger
    drawChromeHeader(ctx, 'Ledger & Khata', 'Apna Bazaar Supermart', tGlobal);

    // Left: Raw invoice card being scanned
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E2E8F0';
    drawRoundedRect(ctx, 48, 92, 540, 520, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
    ctx.fillText('SAMPLE SUPPLIER INVOICE', 78, 128);

    ctx.fillStyle = '#0B2545';
    ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Tax Invoice #SWM-4812', 78, 166);
    ctx.fillStyle = '#475569';
    ctx.font = '400 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Sahyadri Wholesale Mart · APMC Vashi', 78, 194);
    ctx.fillText('Date: 18/12/2026  ·  Paid via UPI', 78, 220);

    const lines = [
      ['Fortune Sunlite Oil 5L × 10', '₹6,800'],
      ['Aashirvaad Atta 10kg × 8', '₹3,280'],
      ['Tata Salt 1kg × 20', '₹520'],
      ['Subtotal', '₹10,600'],
      ['CGST (2.5%) + SGST (2.5%)', '₹530'],
      ['Grand Total', '₹11,130'],
    ];
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(78, 248, 480, 1);

    lines.forEach(([l, v], idx) => {
      const ly = 292 + idx * 46;
      const isTotal = idx === 5;
      if (isTotal) {
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(78, ly - 28, 480, 1);
      }
      ctx.fillStyle = isTotal ? '#0B2545' : '#334155';
      ctx.font = isTotal
        ? '700 18px "DM Sans", system-ui, sans-serif'
        : '400 16px "DM Sans", system-ui, sans-serif';
      ctx.fillText(l, 78, ly);
      ctx.font = isTotal
        ? '700 19px "JetBrains Mono", monospace'
        : '500 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(v, 558, ly);
      ctx.textAlign = 'left';
    });

    // Scanning beam sweep
    if (localT < 0.58) {
      const sweep = (localT / 0.58) % 1;
      const beamY = 120 + Math.sin(sweep * Math.PI) * 440;
      const beamGrad = ctx.createLinearGradient(0, beamY - 24, 0, beamY + 24);
      beamGrad.addColorStop(0, 'rgba(0, 112, 186, 0)');
      beamGrad.addColorStop(0.5, 'rgba(0, 112, 186, 0.28)');
      beamGrad.addColorStop(1, 'rgba(0, 112, 186, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(58, beamY - 24, 520, 48);
      ctx.fillStyle = '#0070BA';
      ctx.fillRect(58, beamY - 1.5, 520, 3);
    }

    // Right: Extracted Ledger Card
    const extIn = easeOutCubic((localT - 0.22) / 0.18);
    ctx.save();
    ctx.globalAlpha = extIn;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = localT > 0.65 ? '#16A34A' : '#E2E8F0';
    ctx.lineWidth = localT > 0.65 ? 2 : 1;
    drawRoundedRect(ctx, 628, 92 + (1 - extIn) * 24, 604, 520, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0070BA';
    ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
    ctx.fillText('GEMINI STRUCTURED EXTRACTION', 658, 128);

    ctx.fillStyle = '#0B2545';
    ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Sahyadri Wholesale Mart', 658, 166);
    ctx.fillStyle = '#64748B';
    ctx.font = '400 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Stock Purchase  ·  UPI QR  ·  GST Input Credit ₹530', 658, 194);

    // Extracted JSON summary rows
    const extracted = [
      ['Counterparty', 'Sahyadri Wholesale Mart'],
      ['Entry Type', 'Stock Purchase'],
      ['Line Items Parsed', '3 SKUs (Oil, Atta, Salt)'],
      ['GST Claimable', '₹530 (CGST + SGST)'],
      ['Grand Total', '₹11,130'],
    ];
    extracted.forEach(([k, v], idx) => {
      const ey = 250 + idx * 48;
      ctx.fillStyle = '#F8FAFC';
      drawRoundedRect(ctx, 658, ey - 24, 544, 38, 6);
      ctx.fill();
      ctx.fillStyle = '#64748B';
      ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
      ctx.fillText(k, 676, ey);
      ctx.fillStyle = '#0B2545';
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(v, 1184, ey);
      ctx.textAlign = 'left';
    });

    // Save button transforming to Saved state
    const isSaved = localT > 0.65;
    ctx.fillStyle = isSaved ? '#15803D' : '#0B2545';
    drawRoundedRect(ctx, 658, 514, 544, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 16px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isSaved ? 'Saved to Live Ledger  ·  GST Updated Immediately' : 'Save Entry to Live Ledger',
      930,
      546,
    );
    ctx.textAlign = 'left';
    ctx.restore();
  } else if (sceneIdx === 3) {
    // SCENE 4: Track 3 - Autonomous AI Teammates
    drawChromeHeader(ctx, 'AI Teammates', 'Apna Bazaar Supermart', tGlobal);

    ctx.fillStyle = '#0070BA';
    ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
    ctx.fillText('TRACK 3  ·  AUTONOMOUS AI TEAMMATES', 48, 102);
    ctx.fillStyle = '#0B2545';
    ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Action Queue — Ready in Hinglish', 48, 140);

    // Language switch badge
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 976, 104, 256, 42, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0B2545';
    ctx.font = '600 14px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Draft Language: Hinglish', 1002, 130);

    // Primary Agent Card
    const approved = localT > 0.62;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = approved ? '#16A34A' : '#E2E8F0';
    ctx.lineWidth = approved ? 2 : 1;
    drawRoundedRect(ctx, 48, 174, 1184, 304, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#DC2626';
    ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Collections  ·  WhatsApp  ·  High Priority', 80, 210);

    ctx.fillStyle = '#0B2545';
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Collect ₹11,050 overdue udhaar before weekend rush', 80, 248);

    ctx.fillStyle = '#475569';
    ctx.font = '500 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText('To: Nitin Sawant & Meera Kulkarni  ·  Est. impact: Recover ₹11,050 in 48 hours', 80, 278);

    // Draft message box with typewriter reveal
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, 80, 300, 1120, 96, 10);
    ctx.fill();
    ctx.stroke();

    const msg =
      'Namaskar team, Apna Bazaar Supermart se GST invoice reminder — SeaView Society ka ₹38,500 balance 19 din se pending hai. Seedha UPI se pay karein: apnabazaar.dadar@paytm. Dhanyavaad!';
    const chars = Math.floor(msg.length * clamp01((localT - 0.12) / 0.36));
    ctx.fillStyle = '#1E293B';
    ctx.font = '400 17px "DM Sans", system-ui, sans-serif';
    wrapText(ctx, msg.slice(0, chars), 102, 338, 1076, 26);

    // Approve button
    ctx.fillStyle = approved ? '#15803D' : '#0B2545';
    drawRoundedRect(ctx, 80, 414, 290, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(approved ? 'Executed  ·  WhatsApp Queued' : 'Approve & Execute', 225, 441);
    ctx.textAlign = 'left';

    // Secondary queued items
    const secondary = [
      { title: 'Draft restock PO for Sunflower Oil & Atta', tag: 'Inventory · Avoid ₹18,200 lost sales' },
      { title: 'Verify flagged ₹890 duplicate UPI scan', tag: 'Risk & Refunds · Prevent dispute' },
    ];
    secondary.forEach((s, idx) => {
      const sy = 498 + idx * 66;
      const sAlpha = easeOutCubic((localT - 0.28 - idx * 0.12) / 0.15);
      ctx.save();
      ctx.globalAlpha = sAlpha;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E2E8F0';
      drawRoundedRect(ctx, 48, sy, 1184, 54, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0B2545';
      ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
      ctx.fillText(s.title, 78, sy + 32);
      ctx.fillStyle = '#0070BA';
      ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(s.tag, 1204, sy + 32);
      ctx.textAlign = 'left';
      ctx.restore();
    });
  } else if (sceneIdx === 4) {
    // SCENE 5: Track 2 - Financial Journeys (Capital & Cover)
    drawChromeHeader(ctx, 'Capital & Cover', 'Apna Bazaar Supermart', tGlobal);

    ctx.fillStyle = '#0070BA';
    ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
    ctx.fillText('TRACK 2  ·  AI-POWERED FINANCIAL JOURNEYS', 48, 102);
    ctx.fillStyle = '#0B2545';
    ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Working Capital & Shop Micro-Insurance', 48, 140);

    // Animated daily deduction slider from 6% -> 14% -> 10%
    const sliderPct =
      localT < 0.35
        ? 6 + (localT / 0.35) * 8
        : localT < 0.65
          ? 14 - ((localT - 0.35) / 0.30) * 4
          : 10;
    const roundedPct = Math.round(sliderPct);
    const dailyInflow = 61333;
    const dailyDeduct = Math.round((dailyInflow * roundedPct) / 100);

    // Left Card: Slider configurator
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E2E8F0';
    drawRoundedRect(ctx, 48, 174, 480, 424, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Requested Working Capital', 80, 218);
    ctx.fillStyle = '#0B2545';
    ctx.font = '700 36px "JetBrains Mono", monospace';
    ctx.fillText('₹2,25,000', 80, 264);

    ctx.fillStyle = '#475569';
    ctx.font = '500 15px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Daily UPI Auto-Deduct Comfort', 80, 326);
    ctx.fillStyle = '#0070BA';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(`${roundedPct}%  (₹${dailyDeduct.toLocaleString('en-IN')}/day)`, 80, 360);

    // Slider track
    const sx = 80;
    const sw = 416;
    ctx.fillStyle = '#E2E8F0';
    drawRoundedRect(ctx, sx, 386, sw, 10, 5);
    ctx.fill();
    const frac = (sliderPct - 5) / 15;
    ctx.fillStyle = '#0070BA';
    drawRoundedRect(ctx, sx, 386, sw * frac, 10, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx + sw * frac, 391, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#0B2545';
    ctx.fill();

    // Liquid cashflow readout
    ctx.fillStyle = '#ECFDF5';
    drawRoundedRect(ctx, 80, 434, 416, 68, 10);
    ctx.fill();
    ctx.fillStyle = '#065F46';
    ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Daily cash kept liquid in your bank', 100, 463);
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(`₹${(dailyInflow - dailyDeduct).toLocaleString('en-IN')} / day  (${100 - roundedPct}%)`, 100, 488);

    ctx.fillStyle = '#0B2545';
    drawRoundedRect(ctx, 80, 526, 416, 46, 8);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Explain My Eligibility', 288, 554);
    ctx.textAlign = 'left';

    // Right Card: Cashflow chart + AI verdict
    const resAlpha = easeOutCubic((localT - 0.35) / 0.18);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E2E8F0';
    drawRoundedRect(ctx, 560, 174, 672, 224, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0B2545';
    ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Projected 6-Month Take-Home After Auto-Deduct', 590, 210);

    const chartLeft = 596;
    const chartBottom = 360;
    const chartW = 600;
    const liquidRatio = (100 - roundedPct) / 100;
    // Gross inflow line
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(chartLeft, 240, chartW, chartBottom - 240);
    // Net after deduction
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(chartLeft, chartBottom - (chartBottom - 240) * liquidRatio, chartW, (chartBottom - 240) * liquidRatio);
    ctx.strokeStyle = '#0070BA';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(chartLeft, chartBottom - (chartBottom - 240) * liquidRatio);
    ctx.lineTo(chartLeft + chartW, chartBottom - (chartBottom - 240) * liquidRatio);
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = resAlpha;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0070BA';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 560, 420, 672, 178, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#15803D';
    ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
    ctx.fillText('STRONG FIT  ·  PLAIN-LANGUAGE UNDERWRITING', 590, 454);
    ctx.fillStyle = '#0B2545';
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Comfortable repayment without squeezing stock buys', 590, 486);
    ctx.fillStyle = '#475569';
    ctx.font = '400 15px "DM Sans", system-ui, sans-serif';
    wrapText(
      ctx,
      'Your ₹18.4L monthly UPI inflow and 74% repeat buyers comfortably support ₹2.25L at 10% daily auto-deduct — paired with ₹5L Shop & Stock Shield cover at ₹299/mo.',
      590,
      516,
      612,
      24,
    );
    ctx.restore();
  } else {
    // SCENE 6: Track 1 - Growth Studio & Ask Munim Copilot + Outro
    if (localT < 0.72) {
      drawChromeHeader(ctx, 'Growth Studio', 'Apna Bazaar Supermart', tGlobal);

      ctx.fillStyle = '#0070BA';
      ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
      ctx.fillText('TRACK 1  ·  MERCHANT GROWTH AI & COPILOT', 48, 102);
      ctx.fillStyle = '#0B2545';
      ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('WhatsApp Campaign & Live Ask Munim', 48, 140);

      // Left: WhatsApp reactivation card
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E2E8F0';
      drawRoundedRect(ctx, 48, 174, 588, 420, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0B2545';
      ctx.font = '700 19px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Weekend Grocery Bundle (Hinglish)', 80, 216);
      ctx.fillStyle = '#64748B';
      ctx.font = '500 13px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Best send window: Friday 5:30 PM  ·  Est. 28–35 repeat visits', 80, 242);

      ctx.fillStyle = '#ECFDF5';
      ctx.strokeStyle = '#A7F3D0';
      drawRoundedRect(ctx, 80, 268, 524, 214, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#064E3B';
      ctx.font = '400 17px "DM Sans", system-ui, sans-serif';
      wrapText(
        ctx,
        'Namaste Dadar West! Is weekend Apna Bazaar Supermart par Oil 5L + Atta 10kg combo par flat ₹150 ki bachat. WhatsApp par order karein ya express POS lane par aaiye — free delivery within 2 km!',
        104,
        312,
        476,
        28,
      );

      ctx.fillStyle = '#0B2545';
      drawRoundedRect(ctx, 80, 508, 250, 44, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Queue Campaign Send', 205, 535);
      ctx.textAlign = 'left';

      // Right: Ask Munim Copilot slide-over
      const copilotIn = easeOutCubic((localT - 0.16) / 0.18);
      ctx.save();
      ctx.globalAlpha = copilotIn;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0070BA';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 672 + (1 - copilotIn) * 32, 174, 560, 420, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0B2545';
      ctx.font = '700 19px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Ask Munim Copilot', 704, 216);

      // User bubble
      ctx.fillStyle = '#0B2545';
      drawRoundedRect(ctx, 790, 248, 410, 56, 10);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '500 15px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Which customer owes the most overdue udhaar?', 812, 281);

      // Assistant bubble
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#E2E8F0';
      drawRoundedRect(ctx, 704, 326, 496, 198, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.font = '400 16px "DM Sans", system-ui, sans-serif';
      wrapText(
        ctx,
        'Nitin Sawant (Flat 4B) par ₹6,850 19 din se pending hai — yeh sabse zyada overdue hai. Uske baad Meera Kulkarni par ₹4,200 (12 din). Dono ke liye WhatsApp UPI reminder queue karna best rahega.',
        728,
        364,
        452,
        26,
      );
      ctx.fillStyle = '#0070BA';
      ctx.font = '600 14px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Action: Review Overdue Reminders ↗', 728, 496);
      ctx.restore();
    } else {
      // Closing end slate
      const endIn = easeOutCubic((localT - 0.72) / 0.14);
      ctx.fillStyle = '#0B2545';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.save();
      ctx.globalAlpha = endIn;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7DD3FC';
      ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Paytm Build for India AI Hackathon  ·  Mumbai Edition', CANVAS_W / 2, 240);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 68px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Munim AI', CANVAS_W / 2, 324);

      ctx.fillStyle = '#E0F2FE';
      ctx.font = '400 22px "DM Sans", system-ui, sans-serif';
      ctx.fillText(
        'From accepting UPI payments to growing with an autonomous AI teammate.',
        CANVAS_W / 2,
        378,
      );

      ctx.fillStyle = '#38BDF8';
      ctx.font = '500 15px "JetBrains Mono", monospace';
      ctx.fillText(
        'Track 1 Growth AI   ·   Track 2 Financial Journeys   ·   Track 3 AI Teammates',
        CANVAS_W / 2,
        452,
      );
      ctx.restore();
      ctx.textAlign = 'left';
    }
  }

  if (showCaptions && !(sceneIdx === 5 && localT >= 0.72)) {
    drawCaptionBar(ctx, scene.caption);
  }
  drawProgressStrip(ctx, tGlobal);
}

const SAVED_AUDIO_PATHS = [
  '/audio/demo/scene-0.mp3',
  '/audio/demo/scene-1.mp3',
  '/audio/demo/scene-2.mp3',
  '/audio/demo/scene-3.mp3',
  '/audio/demo/scene-4.mp3',
  '/audio/demo/scene-5.mp3',
];

export default function DemoVideoPlayer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const lastSpokenSceneRef = useRef<number>(-1);
  const recorderRef = useRef<MediaRecorder | null>(null);

  // Web Audio refs for realistic Gemini studio female TTS playback (Kore) & video muxing
  const audioCtxRef = useRef<AudioContext | null>(null);
  const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioBufferCacheRef = useRef<Map<number, AudioBuffer>>(new Map());
  const inFlightTtsRef = useRef<Map<number, Promise<AudioBuffer>>>(new Map());
  const playGenRef = useRef<number>(0);
  const activeVoiceSceneRef = useRef<number | null>(null);
  const quotaHitRef = useRef<boolean>(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);
  const [narrationOn, setNarrationOn] = useState(true);
  const [showCaptions, setShowCaptions] = useState(true);
  const [loadingVoice, setLoadingVoice] = useState(false);
  const [cachedCount, setCachedCount] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportStage, setExportStage] = useState<string>('');
  const [exportProgress, setExportProgress] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);

  // Refs synced inside requestAnimationFrame so playback always reads fresh state
  const currentTimeRef = useRef(0);
  const speedRef = useRef<1 | 1.5 | 2>(1);
  const activeAudioDurationRef = useRef<number>(15);
  const loadingVoiceRef = useRef(false);

  currentTimeRef.current = currentTime;
  speedRef.current = speed;
  loadingVoiceRef.current = loadingVoice;

  const activeSceneIndex = Math.min(5, Math.floor(Math.max(0, currentTime) / 15));
  const activeScene = SCENES[activeSceneIndex];

  const getAudioContext = useCallback(async () => {
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      try {
        await audioCtxRef.current.resume();
      } catch {
        // Ignore resume failure outside user gesture; retried on click
      }
    }
    return audioCtxRef.current;
  }, []);

  const countCached = useCallback(() => {
    setCachedCount(audioBufferCacheRef.current.size);
  }, []);

  // Preload storefront image
  useEffect(() => {
    const img = new Image();
    img.src = HERO_STOREFRONT_IMAGE;
    img.onload = () => {
      heroImgRef.current = img;
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) renderScene(ctx, currentTimeRef.current, img, showCaptions);
    };
    heroImgRef.current = img;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopSpeech = useCallback(() => {
    playGenRef.current += 1;
    activeVoiceSceneRef.current = null;
    if (currentSourceRef.current) {
      try {
        currentSourceRef.current.onended = null;
        currentSourceRef.current.stop();
        currentSourceRef.current.disconnect();
      } catch {
        // Already stopped
      }
      currentSourceRef.current = null;
    }
    setLoadingVoice(false);
    loadingVoiceRef.current = false;
  }, []);

  const fetchSceneAudioBuffer = useCallback(
    async (sceneIdx: number): Promise<AudioBuffer> => {
      const cached = audioBufferCacheRef.current.get(sceneIdx);
      if (cached) return cached;

      const existingPromise = inFlightTtsRef.current.get(sceneIdx);
      if (existingPromise) return existingPromise;

      const promise = (async () => {
        const res = await fetch(SAVED_AUDIO_PATHS[sceneIdx]);
        if (!res.ok) {
          throw new Error(`Could not load stored audio for scene ${sceneIdx + 1}.`);
        }
        const arrayBuf = await res.arrayBuffer();
        const ctx = await getAudioContext();
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        audioBufferCacheRef.current.set(sceneIdx, decoded);
        countCached();
        return decoded;
      })();

      inFlightTtsRef.current.set(sceneIdx, promise);
      try {
        return await promise;
      } finally {
        inFlightTtsRef.current.delete(sceneIdx);
      }
    },
    [getAudioContext, countCached],
  );

  // Preload all 6 stored local MP3 files immediately on mount (zero API cost)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (let i = 0; i < SAVED_AUDIO_PATHS.length; i++) {
        if (cancelled) return;
        try {
          const res = await fetch(SAVED_AUDIO_PATHS[i]);
          if (!res.ok) continue;
          const arrayBuf = await res.arrayBuffer();
          if (cancelled) return;
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioCtx();
          }
          const decoded = await audioCtxRef.current.decodeAudioData(arrayBuf.slice(0));
          audioBufferCacheRef.current.set(i, decoded);
          countCached();
        } catch {
          // Will load cleanly on demand when playing
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [countCached]);

  const playSceneVoice = useCallback(
    async (sceneIdx: number, sceneFraction = 0) => {
      if (!narrationOn || exporting || quotaHitRef.current) return;
      stopSpeech();
      const myGen = playGenRef.current;
      activeVoiceSceneRef.current = sceneIdx;
      setVoiceError(null);
      setLoadingVoice(true);
      loadingVoiceRef.current = true;

      try {
        const buffer = await fetchSceneAudioBuffer(sceneIdx);
        if (playGenRef.current !== myGen) return;

        const ctx = await getAudioContext();
        if (playGenRef.current !== myGen) return;

        activeAudioDurationRef.current = Math.max(4, buffer.duration);

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = speedRef.current;
        source.connect(ctx.destination);
        currentSourceRef.current = source;

        const clampedFrac = Math.max(0, Math.min(0.92, sceneFraction));
        const safeOffset = clampedFrac * buffer.duration;

        source.onended = () => {
          if (playGenRef.current !== myGen) return;
          currentSourceRef.current = null;
          if (sceneIdx + 1 < SCENES.length) {
            const nextStart = SCENES[sceneIdx + 1].startSec + 0.01;
            lastSpokenSceneRef.current = -1;
            setCurrentTime(nextStart);
          } else {
            setCurrentTime(TOTAL_DURATION_SEC);
            setPlaying(false);
          }
        };

        const syncedTimeline = SCENES[sceneIdx].startSec + clampedFrac * 15;
        currentTimeRef.current = syncedTimeline;
        setCurrentTime(syncedTimeline);

        source.start(0, safeOffset);
        setLoadingVoice(false);
        loadingVoiceRef.current = false;
      } catch (err) {
        if (playGenRef.current !== myGen) return;
        setLoadingVoice(false);
        loadingVoiceRef.current = false;
        activeVoiceSceneRef.current = null;
        setVoiceError(err instanceof Error ? err.message : 'Unable to load Kore voiceover.');
      }
    },
    [narrationOn, exporting, stopSpeech, fetchSceneAudioBuffer, getAudioContext],
  );

  // Sync playback rate on live speed change
  useEffect(() => {
    if (currentSourceRef.current) {
      currentSourceRef.current.playbackRate.value = speed;
    }
  }, [speed]);

  // Redraw canvas whenever time or captions update
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      renderScene(ctx, currentTime, heroImgRef.current, showCaptions);
    }
  }, [currentTime, showCaptions]);

  // Playback loop — freezes cleanly while voiceover buffer is loading so no timestamps get skipped!
  useEffect(() => {
    if (!playing || exporting) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      // Never advance silently past timestamps while waiting for studio voice to load
      if (narrationOn && loadingVoiceRef.current) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const prev = currentTimeRef.current;
      const curSceneIdx = Math.min(5, Math.floor(Math.max(0, prev) / 15));
      const sceneDur =
        narrationOn && activeVoiceSceneRef.current === curSceneIdx
          ? Math.max(4, activeAudioDurationRef.current)
          : 15;
      // Map 1 real second -> proportional slice of the 15s visual scene so voice & visuals finish together
      const timelineRate = 15 / sceneDur;
      const next = prev + dt * speedRef.current * timelineRate;

      const nextSceneIdx = Math.min(5, Math.floor(next / 15));
      // Hold at end of scene until the audio clip's natural onended advances us cleanly
      if (narrationOn && activeVoiceSceneRef.current === curSceneIdx && nextSceneIdx > curSceneIdx && currentSourceRef.current) {
        const clamped = SCENES[curSceneIdx].endSec - 0.02;
        currentTimeRef.current = clamped;
        setCurrentTime(clamped);
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (next >= TOTAL_DURATION_SEC) {
        currentTimeRef.current = TOTAL_DURATION_SEC;
        setCurrentTime(TOTAL_DURATION_SEC);
        setPlaying(false);
        stopSpeech();
        return;
      }

      currentTimeRef.current = next;
      setCurrentTime(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
    };
  }, [playing, exporting, narrationOn, stopSpeech]);

  // Trigger realistic Gemini female voiceover when entering a new scene during playback
  useEffect(() => {
    if (playing && !exporting && narrationOn) {
      if (lastSpokenSceneRef.current !== activeSceneIndex) {
        lastSpokenSceneRef.current = activeSceneIndex;
        const offsetInScene = Math.max(0, currentTimeRef.current - SCENES[activeSceneIndex].startSec);
        const frac = offsetInScene > 0.6 ? Math.min(0.9, offsetInScene / 15) : 0;
        void playSceneVoice(activeSceneIndex, frac);
      }
    }
  }, [activeSceneIndex, playing, exporting, narrationOn, playSceneVoice]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopSpeech();
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, [stopSpeech]);

  const handleTogglePlay = () => {
    if (playing) {
      setPlaying(false);
      stopSpeech();
    } else {
      void getAudioContext();
      if (currentTimeRef.current >= TOTAL_DURATION_SEC - 0.1) {
        currentTimeRef.current = 0;
        setCurrentTime(0);
      }
      lastSpokenSceneRef.current = -1;
      setPlaying(true);
    }
  };

  const handleRestart = () => {
    void getAudioContext();
    stopSpeech();
    lastSpokenSceneRef.current = -1;
    currentTimeRef.current = 0;
    setCurrentTime(0);
    setPlaying(true);
  };

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_DURATION_SEC - 0.05, sec));
    stopSpeech();
    lastSpokenSceneRef.current = -1;
    currentTimeRef.current = clamped;
    setCurrentTime(clamped);
    // If already playing, immediately restart audio cleanly at the new timestamp
    if (playing && narrationOn && !exporting) {
      const targetScene = Math.min(5, Math.floor(clamped / 15));
      lastSpokenSceneRef.current = targetScene;
      const frac = Math.max(0, Math.min(0.9, (clamped - SCENES[targetScene].startSec) / 15));
      void playSceneVoice(targetScene, frac);
    }
  };

  const handleToggleNarration = () => {
    if (narrationOn) {
      stopSpeech();
      setNarrationOn(false);
    } else {
      quotaHitRef.current = false;
      setVoiceError(null);
      void getAudioContext();
      setNarrationOn(true);
      lastSpokenSceneRef.current = -1;
    }
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || exporting) return;
    setExportError(null);
    setVoiceError(null);

    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setExportError('Video export is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    stopSpeech();
    setPlaying(false);
    setExporting(true);
    setExportProgress(0);

    try {
      const ctx = await getAudioContext();

      // 1. Load all 6 stored studio female voice MP3s (zero API calls)
      const buffers: AudioBuffer[] = [];
      for (let i = 0; i < SCENES.length; i++) {
        setExportStage(`Loading audio ${i + 1}/6`);
        setExportProgress(Math.round(((i + 0.5) / SCENES.length) * 20));
        const buf = await fetchSceneAudioBuffer(i);
        buffers.push(buf);
      }

      // Match each scene duration tightly to its spoken clip so there is zero dead silence
      const sceneDurations = buffers.map((b) => Math.max(8, b.duration + 0.45));
      const sceneStarts: number[] = [];
      let cursor = 0;
      for (const dur of sceneDurations) {
        sceneStarts.push(cursor);
        cursor += dur;
      }
      const totalExportRealSec = cursor;

      // 2. Combine canvas video track + Web Audio female narration track
      const videoStream = canvas.captureStream(30);
      const audioDest = ctx.createMediaStreamDestination();
      const combinedStream = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...audioDest.stream.getAudioTracks(),
      ]);

      const preferredTypes = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];
      const mimeType =
        preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || 'video/webm';

      const recorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: 3_200_000,
        audioBitsPerSecond: 128_000,
      });
      recorderRef.current = recorder;

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const stoppedPromise = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });

      setExportStage('Recording HD video with voiceover');
      recorder.start();

      // Schedule all 6 female voice clips accurately into the export stream
      const audioBaseTime = ctx.currentTime + 0.08;
      const scheduledNodes: AudioBufferSourceNode[] = [];
      buffers.forEach((buf, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(audioDest);
        src.start(audioBaseTime + sceneStarts[idx]);
        scheduledNodes.push(src);
      });

      const startPerf = performance.now();
      const canvasCtx = canvas.getContext('2d');

      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const elapsed = (now - startPerf) / 1000;
          const pct = clamp01(elapsed / totalExportRealSec);

          // Map real elapsed time cleanly onto each scene's 0..15s visual range
          let sIdx = 0;
          for (let i = 0; i < SCENES.length; i++) {
            if (elapsed >= sceneStarts[i]) sIdx = i;
          }
          const localFrac = clamp01((elapsed - sceneStarts[sIdx]) / sceneDurations[sIdx]);
          const simTime = Math.min(
            TOTAL_DURATION_SEC,
            SCENES[sIdx].startSec + localFrac * 15,
          );

          if (canvasCtx) renderScene(canvasCtx, simTime, heroImgRef.current, true);
          setExportProgress(20 + Math.round(pct * 80));
          setCurrentTime(simTime);

          if (pct >= 1 || !recorderRef.current || recorderRef.current.state === 'inactive') {
            resolve();
            return;
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

      scheduledNodes.forEach((n) => {
        try {
          n.stop();
        } catch {
          // Already ended
        }
      });

      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      await stoppedPromise;

      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'munim-ai-demo-female-voice.webm';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Could not export narrated video file.');
    } finally {
      setExporting(false);
      setExportStage('');
      setExportProgress(0);
      recorderRef.current = null;
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#0B2545]">
            Animated Demo Video (1:30 Script Walkthrough)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Preview all 6 scenes with realistic studio female narration, or download a narrated
            .webm video for Google Drive.
          </p>
        </div>

        <button
          onClick={() => void handleExportVideo()}
          disabled={exporting}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0070BA] hover:bg-[#00529B] disabled:opacity-70 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {exporting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              {exportStage || 'Exporting'} {exportProgress}%
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              Download Video with Voice
            </>
          )}
        </button>
      </div>

      {/* 16:9 Canvas Stage */}
      <div className="bg-[#0B2545] relative aspect-video w-full">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onClick={handleTogglePlay}
          className="w-full h-full block cursor-pointer"
        />
        {!playing && !exporting && currentTime === 0 && (
          <button
            onClick={handleTogglePlay}
            aria-label="Play demo video"
            className="absolute inset-0 flex items-center justify-center bg-[#0B2545]/25 hover:bg-[#0B2545]/15 transition-colors cursor-pointer"
          >
            <span className="w-16 h-16 rounded-full bg-white text-[#0B2545] flex items-center justify-center shadow-lg">
              <Play className="w-7 h-7 ml-1" />
            </span>
          </button>
        )}
        {loadingVoice && playing && (
          <div className="absolute top-4 right-4 px-3 py-1.5 bg-[#0B2545]/90 text-white text-xs rounded-md flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-300" />
            Loading studio voice…
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 space-y-3">
        {/* Scrubber */}
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-slate-600 tabular-nums w-10">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={TOTAL_DURATION_SEC}
            step={0.1}
            value={currentTime}
            disabled={exporting}
            onChange={(e) => handleSeek(Number(e.target.value))}
            aria-label="Video timeline"
            className="flex-1 accent-[#0070BA] cursor-pointer"
          />
          <span className="font-mono text-xs text-slate-500 tabular-nums w-10 text-right">
            1:30
          </span>
        </div>

        {/* Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleTogglePlay}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0B2545] hover:bg-[#133663] disabled:opacity-50 rounded-md cursor-pointer"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              onClick={handleRestart}
              disabled={exporting}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restart
            </button>
            <button
              onClick={handleToggleNarration}
              disabled={exporting}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border rounded-md cursor-pointer ${
                narrationOn
                  ? 'text-[#0070BA] bg-sky-50 border-sky-200'
                  : 'text-slate-600 bg-white border-slate-300'
              }`}
            >
              {narrationOn ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              Voice: Neerja (Free)
            </button>
            <button
              onClick={() => setShowCaptions((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border rounded-md cursor-pointer ${
                showCaptions
                  ? 'text-[#0070BA] bg-sky-50 border-sky-200'
                  : 'text-slate-600 bg-white border-slate-300'
              }`}
            >
              <Captions className="w-3.5 h-3.5" />
              Captions
            </button>
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-md">
            {([1, 1.5, 2] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                disabled={exporting}
                className={`px-2 py-1 text-xs font-medium rounded cursor-pointer tabular-nums ${
                  speed === s ? 'bg-white text-[#0B2545] shadow-xs' : 'text-slate-600'
                }`}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>

        {/* Clickable Chapter Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
          {SCENES.map((s) => {
            const active = s.index === activeSceneIndex;
            return (
              <button
                key={s.label}
                disabled={exporting}
                onClick={() => handleSeek(s.startSec + 0.2)}
                className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'bg-white border-[#0070BA] text-[#0B2545]'
                    : 'bg-white/70 border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <span className="block font-mono text-[11px] text-slate-500 tabular-nums">
                  {s.label}
                </span>
                <span className="block text-xs font-medium truncate mt-0.5">{s.title}</span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-500">
          Now showing: <span className="font-medium text-slate-700">{activeScene.title}</span>
          {' · '}Stored local Indian female audio (Neerja · Zero API calls)
          {narrationOn && (
            <>
              {' · '}
              <span className="tabular-nums font-medium text-slate-700">
                Loaded: {cachedCount}/6 clips
              </span>
            </>
          )}
        </p>

        {(voiceError || exportError) && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {exportError || voiceError}
          </p>
        )}
      </div>
    </section>
  );
}
