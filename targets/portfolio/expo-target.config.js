/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'PortfolioWidget',
  displayName: 'Portfolio',
  bundleIdentifier: '.PortfolioWidget',
  deploymentTarget: '16.4',
  colors: {
    $accent: '#ffd60a',
    $widgetBackground: '#020d24',
  },
  entitlements: {
    'com.apple.security.application-groups':
      config.ios.entitlements['com.apple.security.application-groups'],
  },
});
