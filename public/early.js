// Runs before first paint (loaded as a blocking script in <head>).
// Flags that JavaScript is available so the CSS can show the intro splash
// and scroll-reveal animations only when the scripts will actually run.
document.documentElement.className += ' js';
