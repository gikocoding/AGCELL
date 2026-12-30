const fs = require("fs");

const a = (action, label, snapshot) =>
  `@Audit('${action}', ${label}${snapshot ? `, '${snapshot}'` : ""})`;

const plan = {
  units: {
    "@Post()": a("CREATE_UNIT", "unitLabel"),
    "@Patch(':id')": a("UPDATE_UNIT", "unitLabel"),
    "@Delete(':id')": a("SOFT_DELETE", "unitLabel", "phoneUnit"),
    "@Post(':id/restore')": a("RESTORE_UNIT", "unitLabel"),
    "@Post('bulk-update')": a("BULK_EDIT", "bulkLabel"),
  },
  sales: {
    "@Post()": a("POS_SALE", "saleLabel"),
    "@Patch(':id/verify')": a("VERIFY_SALE", "saleLabel"),
    "@Patch(':id/cancel')": a("CANCEL_SALE", "saleLabel"),
  },
  purchases: {
    "@Post()": a("CREATE_PURCHASE", "codeLabel"),
    "@Patch(':id')": a("UPDATE_PURCHASE", "codeLabel"),
    "@Delete(':id')": a("DELETE_PURCHASE", "codeLabel", "purchase"),
    "@Post(':id/units')": a("PURCHASE_ADD_UNIT", "codeLabel", "purchase"),
    "@Delete(':id/units/:unitId')": a(
      "PURCHASE_REMOVE_UNIT",
      "codeLabel",
      "purchase",
    ),
    "@Patch(':id/receive')": a("PURCHASE_RECEIVED", "codeLabel", "purchase"),
    "@Patch(':id/pay')": a("PURCHASE_PAID", "codeLabel", "purchase"),
  },
  master: {
    "@Post('users')": a("CREATE_SELLER", "userLabel"),
    "@Patch('users/:id')": a("UPDATE_SELLER", "userLabel"),
    "@Delete('users/:id')": a("DELETE_SELLER", "userLabel", "user"),
    "@Patch('users/:id/seller-group')": a(
      "CHANGE_SELLER_GROUP",
      "userLabel",
      "user",
    ),
    "@Post('suppliers')": a("CREATE_SUPPLIER", "nameLabel"),
    "@Patch('suppliers/:id')": a("UPDATE_SUPPLIER", "nameLabel"),
    "@Delete('suppliers/:id')": a("DELETE_SUPPLIER", "nameLabel", "supplier"),
    "@Post('customers')": a("CREATE_CUSTOMER", "nameLabel"),
    "@Patch('customers/:id')": a("UPDATE_CUSTOMER", "nameLabel"),
    "@Delete('customers/:id')": a("DELETE_CUSTOMER", "nameLabel", "customer"),
    "@Patch('settings')":
      "@Audit((_, req) => (req.body.profitSplit ? 'PROFIT_SPLIT_UPDATE' : 'SETTINGS_UPDATE'), (_, req) => JSON.stringify(req.body))",
  },
  cash: {
    "@Post('accounts')": a("CREATE_CASH_ACCOUNT", "nameLabel"),
    "@Patch('accounts/:id')": a("UPDATE_CASH_ACCOUNT", "nameLabel"),
    "@Delete('accounts/:id')": a(
      "DELETE_CASH_ACCOUNT",
      "nameLabel",
      "cashAccount",
    ),
    "@Post('transactions')": a("CASH_TRANSACTION", "cashLabel"),
  },
  installments: {
    "@Patch(':month')":
      "@Audit((_, req) => (req.body.paid ? 'INSTALLMENT_PAID' : 'INSTALLMENT_UNPAID'), installmentLabel)",
  },
};

for (const [name, routes] of Object.entries(plan)) {
  const file = `backend/src/modules/${name}/${name}.controller.ts`;
  const src = fs.readFileSync(file, "utf8");
  if (src.includes("audit.decorator")) {
    console.log(`SKIP ${name}: udah pernah dipasang`);
    continue;
  }
  const found = new Set();
  const labels = new Set();
  const out = src.split("\n").flatMap((line) => {
    const key = line.trim().replace(/"/g, "'");
    if (!routes[key]) return [line];
    found.add(key);
    (routes[key].match(/\w+Label/g) || []).forEach((l) => labels.add(l));
    return [line.match(/^\s*/)[0] + routes[key], line];
  });
  const imports = [
    "import { Audit } from '../audit/audit.decorator';",
    `import { ${[...labels].join(", ")} } from '../audit/audit.labels';`,
  ];
  fs.writeFileSync(file, [...imports, ...out].join("\n"));
  console.log(`OK ${name}: ${found.size}/${Object.keys(routes).length}`);
  Object.keys(routes)
    .filter((k) => !found.has(k))
    .forEach((k) => console.log(`  TIDAK KETEMU: ${k}`));
}
