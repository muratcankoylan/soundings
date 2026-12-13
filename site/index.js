// Bookmarks from the original research note now point into the paper.
const moved = new Set([
  '#pairs', '#layout', '#projection', '#titles', '#cases', '#radio', '#film',
  '#alignment', '#wall', '#comparison', '#coverage', '#signal', '#listening'
])
function followBookmark() {
  if (moved.has(location.hash)) location.replace('./paper/' + location.hash)
}
followBookmark()
window.addEventListener('hashchange', followBookmark)
