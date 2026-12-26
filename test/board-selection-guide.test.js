import test from 'node:test';
import assert from 'node:assert/strict';
import { boardConfirmationBox, centerBoardTarget } from '../src/ui/BoardSelectionGuide.js';

const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height });
const frame = box(3, 161, 314, 294);
const target = box(112, 218, 80, 110);

test('the upright confirmation stays on screen and chooses a clear side of a projected zone', () => {
  const above = boardConfirmationBox(frame, target, [], 106, 44);
  assert.deepEqual(above, box(99, 166, 106, 44));
  const below = boardConfirmationBox(frame, target, [above], 106, 44);
  assert.deepEqual(below, box(99, 336, 106, 44));
  const right = boardConfirmationBox(frame, target, [above, below], 106, 44);
  assert.deepEqual(right, box(200, 251, 106, 44));
  assert.equal(boardConfirmationBox(frame, target, [above, below, right], 106, 44), null);
  assert.equal(boardConfirmationBox(frame, box(191, 535, 80, 110), [], 106, 44), null);
  assert.equal(boardConfirmationBox(frame, target, [], 320, 44), null);
});

test('phone pan is restored on the field alone and never changes CSS3D camera offsets', () => {
  const element = { isConnected: true, getBoundingClientRect: () => box(191, 535, 80, 110) };
  const host = { scrollLeft: 0, scrollTop: 0, getBoundingClientRect: () => frame, classList: new Set() };
  host.classList.contains = name => host.classList.has(name);
  centerBoardTarget(host, element);
  assert.deepEqual([host.scrollLeft, host.scrollTop], [0, 0]);
  host.classList.add('board-pan-mode');
  centerBoardTarget(host, element);
  assert.deepEqual([host.scrollLeft, host.scrollTop], [71, 282]);
  element.isConnected = false;
  centerBoardTarget(host, element);
  assert.deepEqual([host.scrollLeft, host.scrollTop], [71, 282]);
});

test('opening a stack clears the phone dock even when the entire field fits the viewport', () => {
  const dock = {getBoundingClientRect: () => ({...box(8,351,304,209),height:209})};
  const doc = {defaultView:{innerHeight:568},getElementById:id=>id==='board-decision-prompt'?dock:null};
  let top = 158;
  const host = {ownerDocument:doc, classList:{contains:()=>true},scrollTop:0,scrollLeft:0,
    getBoundingClientRect:()=>box(0,top,320,300),scrollIntoView:()=>{top=0;}};
  const target = {isConnected:true, getBoundingClientRect:()=>box(120,top+90,80,120)};
  centerBoardTarget(host,target);
  assert.equal(top,158);
  centerBoardTarget(host,target,true);
  assert.equal(top,0);
  assert.equal(host.scrollTop,32);
});
