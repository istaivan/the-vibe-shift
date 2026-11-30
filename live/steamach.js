(function (w) {
  var STEAM_ACHS = [
    { id: 'FIRST_SHIFT', name: 'First Shift', desc: 'Enter latent space.' },
    { id: 'FIRST_CATCH', name: 'First Catch', desc: 'Catch a shard.' },
    { id: 'FIRST_WAVE', name: 'First Wave', desc: 'Clear a wave.' },
    { id: 'HIGH_SCORE', name: 'High Score', desc: 'Place a score on the board.' },
    { id: 'MUSIC_OF_THE_BELT', name: 'Music of the Belt', desc: 'Shuffle the in-game beds.' },
    { id: 'YUGA_DWAPARA', name: 'Dwapara', desc: 'Reach Dwapara Yuga.' },
    { id: 'YUGA_TRETA', name: 'Treta', desc: 'Reach Treta Yuga.' },
    { id: 'YUGA_SATYA', name: 'Satya', desc: 'Reach Satya Yuga.' },
    { id: 'HOT_STREAK', name: 'Hot Streak', desc: 'Hold a ten-catch streak.' },
    { id: 'BADGE_VERIFIED', name: 'Verified', desc: 'Earn the Verified badge.' },
    { id: 'BADGE_OFFICIAL', name: 'Official', desc: 'Earn the Official badge.' },
    { id: 'BADGE_GOVERNMENT', name: 'Government', desc: 'Earn the Government badge.' },
    { id: 'BADGE_OMEGA', name: 'Omega', desc: 'Earn the Omega badge.' },
    { id: 'THREE_STARS', name: 'Three Stars', desc: 'Earn three mastery stars.' },
    { id: 'CAPTCHA', name: 'Captcha', desc: 'Pass a doctrine captcha.' },
    { id: 'EPOCH_EVENT', name: 'Epoch Event', desc: 'Survive an epoch event.' },
    { id: 'SHARD_MOD', name: 'Shard Mod', desc: 'Hit a modified shard.' },
    { id: 'PLANET_WON', name: 'Planet Won', desc: 'Win a yuga planet.' },
    { id: 'THUMB_VIBE', name: 'Thumb Vibe', desc: 'Play with touch.' },
    { id: 'GRID_FULL', name: 'Grid Full', desc: 'Fill the grid.' },
    { id: 'VOID_ZONE', name: 'Void Zone', desc: 'Enter a void zone.' },
    { id: 'POKER', name: 'Poker', desc: 'Resolve a poker variant.' },
    { id: 'DOCTRINE', name: 'Doctrine', desc: 'Open the doctrine scroll.' },
    { id: 'LATENT_CLOSED', name: 'Latent Closed', desc: 'Close the campaign.', hidden: true }
  ];
  var KEY = 'vibe:steam-achs';
  var unlocked = new Set();
  try { unlocked = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) {}
  function fire(id) {
    if (unlocked.has(id)) return false;
    var def = STEAM_ACHS.find(function (a) { return a.id === id; });
    if (!def) return false;
    unlocked.add(id);
    try { localStorage.setItem(KEY, JSON.stringify(Array.from(unlocked))); } catch (e) {}
    var n = document.createElement('div');
    n.textContent = '★ ' + def.name + ' — ' + def.desc;
    Object.assign(n.style, { position:'fixed', top:'12px', left:'50%', transform:'translateX(-50%)',
      background:'#050505', color:'#ff00ff', border:'1px solid #4488ff', padding:'8px 12px',
      zIndex:'99999', fontFamily:'Orbitron, sans-serif', fontSize:'13px' });
    document.body.appendChild(n);
    setTimeout(function () { n.remove(); }, 4500);
    return true;
  }
  function consider(ex) {
    ex = ex || {};
    if (ex.launch) fire('FIRST_SHIFT');
    if (ex.catch) fire('FIRST_CATCH');
    if (ex.wave) fire('FIRST_WAVE');
    if (ex.score) fire('HIGH_SCORE');
    if (ex.shuffle) fire('MUSIC_OF_THE_BELT');
    if ((ex.yuga|0) >= 1) fire('YUGA_DWAPARA');
    if ((ex.yuga|0) >= 2) fire('YUGA_TRETA');
    if ((ex.yuga|0) >= 3) fire('YUGA_SATYA');
    if ((ex.streak|0) >= 10) fire('HOT_STREAK');
    if (ex.badge === 'VERIFIED') fire('BADGE_VERIFIED');
    if (ex.badge === 'OFFICIAL') fire('BADGE_OFFICIAL');
    if (ex.badge === 'GOVERNMENT') fire('BADGE_GOVERNMENT');
    if (ex.badge === 'OMEGA') fire('BADGE_OMEGA');
    if ((ex.stars|0) >= 3) fire('THREE_STARS');
    if (ex.captcha) fire('CAPTCHA');
    if (ex.epoch) fire('EPOCH_EVENT');
    if (ex.mod) fire('SHARD_MOD');
    if (ex.planet) fire('PLANET_WON');
    if (ex.mobile) fire('THUMB_VIBE');
    if (ex.grid) fire('GRID_FULL');
    if (ex.void) fire('VOID_ZONE');
    if (ex.poker) fire('POKER');
    if (ex.doctrine) fire('DOCTRINE');
    if (ex.closed) fire('LATENT_CLOSED');
  }
  w.vibeSteam = { STEAM_ACHS: STEAM_ACHS, consider: consider, fire: fire };
  if (STEAM_ACHS.length !== 24) console.warn('[vibe steam] expected 24');
})(window);
