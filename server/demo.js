import { randomUUID } from "node:crypto";
import { utcDay } from "../shared/inventory.js";
export function demoItems() {
  return [
    ["Sony Alpha A7 IV", "Camera", "Maya Patel", 2],
    ["RØDE Wireless GO II", "Audio"],
    ["MacBook Pro 14″", "Computer", "Alex Chen", -2],
    ["Manfrotto Tripod", "Accessory"],
    ["Canon EOS R6", "Camera"],
    ["Zoom H6 Recorder", "Audio", "Sam Rivera", 4],
    ["USB-C Dock", "Accessory"],
    ["Dell XPS 13", "Computer"],
  ].map(([name, category, borrower, offset], i) => ({
    _id: "KD-00" + (i + 1),
    name,
    category,
    loan: borrower ? { borrower, due: utcDay(offset), id: randomUUID() } : null,
  }));
}
