'use strict';
const buddy = window.HanumanBuddy.createBuddy(document.getElementById('stage'), {
  clickable: (rects) => window.buddyApi.clickable(rects),
  hover: (over) => window.buddyApi.hover(over)
});
window.buddyApi.onVisit(async (visit) => {
  const result = await buddy.visit(visit);
  if (result) window.buddyApi.finished(result);
});
