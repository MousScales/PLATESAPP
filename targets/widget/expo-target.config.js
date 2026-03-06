/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: "widget",
  name: "PlatesWidget",
  displayName: "Plates Widget",
  icon: "../assets/platesss.jpg",
  colors: {
    $accent: "#111827",
    $widgetBackground: "#000000",
  },
  images: {
    protein: "../../assets/protein.png",
    carbs: "../../assets/carbs.png",
    cal: "../../assets/cal.png",
  },
  entitlements: {
    "com.apple.security.application-groups": ["group.com.digaifounder.plates"],
  },
};

