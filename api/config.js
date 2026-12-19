module.exports = (req, res) => {
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(
    JSON.stringify({
      usuario: process.env.USUARIO || "ana",
      clave: process.env.CLAVE || "7",
    })
  );
};
