const { createRequire } = require('node:module');
const runtimeRequire = createRequire(process.cwd() + '/package.json');
const mysql = runtimeRequire('mysql2/promise');
const createPool = mysql.createPool;
mysql.createPool = function createProductionPool(options) {
  return createPool({ ...options, connectionLimit: 1 });
};
