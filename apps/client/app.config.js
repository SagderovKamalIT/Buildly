module.exports = ({ config }) => ({
  ...config,
  ...(process.env.BUILDLY_PAGES === "1" && {
    experiments: { ...config.experiments, baseUrl: "/Buildly" },
  }),
});
