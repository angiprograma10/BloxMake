'use strict';

const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');

function section(start, end) {
  const from = html.indexOf(start);
  const to = html.indexOf(end, from + start.length);
  assert.notEqual(from, -1, 'No se encontró el inicio: ' + start);
  assert.notEqual(to, -1, 'No se encontró el final: ' + end);
  return html.slice(from, to);
}

// Desktop must use a bounded three-column grid; the old 100% flex-basis
// made the textarea wider than the composer and pushed controls off-screen.
assert.match(html, /\.workspace-layout \.composer\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*190px\s+minmax\(0,1fr\)\s+48px/s);
assert.match(html, /\.workspace-layout #user-input\s*\{[^}]*min-width:\s*0;[^}]*flex:\s*none;/s);
assert.match(html, /@media \(max-width:900px\)\s*\{[^}]*\.workspace-layout \.composer\s*\{[^}]*flex-wrap:\s*wrap/s);

// Guard against regressions in first-save title, local/cloud merging,
// duplicate sends and destructive deletes on network errors.
const save = section('async function saveCurrentConversation(options = {}) {', 'async function openConversation(id) {');
assert.ok(save.indexOf('currentWorkTitle = firstUser.text') < save.indexOf('saveLocalHistory()'),
  'El título debe actualizarse antes de guardar la copia local.');
assert.match(save, /options\.sync === false/);
assert.match(save, /historyConversations = \[localEntry/);
assert.match(html, /function mergeHistoryEntries\(remoteItems, localItems\)/);
assert.match(html, /historyConversations = mergeHistoryEntries\(remoteItems, localItems\)/);

const send = section('async function sendMessage() {', 'let currentConversationId = ""');
assert.ok(send.indexOf('sendBtn.disabled = true') < send.indexOf('await saveCurrentConversation({ sync:false })'),
  'El botón debe bloquearse antes de guardar/enviar.');
assert.match(send, /fullGameModeRequested = false/);
assert.match(send, /if \(!text \|\| sendBtn\.disabled\) return/);
assert.match(send, /if \(!currentConnectionCode\)/);
assert.match(send, /if \(!isPluginConnected\)/);

// The live Studio monitor must sit beside the chat on desktop and become visible
// while a MEGA task is running, rather than being buried inside the message stream.
assert.match(html, /id="mega-live-sidebar"/);
assert.match(html, /grid-template-columns:\s*250px\s+minmax\(0,1fr\)\s+320px/);
assert.match(html, /const sidePanel = document\.getElementById\("mega-live-sidebar"\)/);
assert.match(html, /sidePanel\.hidden = false/);

const remove = section('async function deleteCurrentConversation() {', 'async function initialize() {');
assert.match(remove, /data\.code !== "HISTORY_DATABASE_NOT_CONFIGURED"/);
assert.match(remove, /No se pudo confirmar el borrado/);
assert.match(remove, /return;/);

assert.match(html, /return value === null \? \(this\.data\[key\] \?\? null\) : value/);
assert.doesNotMatch(html, /async\s+let currentConversationId/);

console.log('MEGA workspace regression contract: OK');
