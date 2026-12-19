import {describe,it,expect} from "vitest";
import {createHmac} from "node:crypto";
import {signature} from "../../lib/payments/signature";
import {sources,grades,subjects} from "../../lib/stem/catalog";
import {bank} from "../../lib/stem/questions";
describe("STEM library",()=>{
 it("covers every grade and subject with unique HTTPS publisher links",()=>{
  expect(new Set(sources.map(s=>s.url)).size).toBe(sources.length);
  for(const g of grades)for(const s of subjects)expect(sources.some(r=>r.grades.includes(g)&&r.subjects.includes(s.slug))).toBe(true);
  for(const s of sources)expect(new URL(s.url).protocol).toBe("https:");
 });
 it("provides five valid original questions for each grade",()=>{for(const g of grades){expect(bank[g]).toHaveLength(5);for(const q of bank[g]){expect(q.options).toHaveLength(4);expect(q.answer).toBeGreaterThanOrEqual(0);expect(q.answer).toBeLessThan(4);expect(q.explanation.length).toBeGreaterThan(10)}}});
});
describe("payment signature",()=>{
 it("verifies exact raw bytes and rejects tampering, missing secrets and malformed hashes",()=>{
 const raw='{"event":"payment.captured"}';const secret="test-key";const sig=createHmac("sha256",secret).update(raw).digest("hex");
 expect(signature(raw,sig,secret)).toBe(true);expect(signature(raw+" ",sig,secret)).toBe(false);expect(signature(raw,sig,"")).toBe(false);expect(signature(raw,"bad",secret)).toBe(false);
 });
});
