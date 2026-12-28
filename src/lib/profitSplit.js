export const DEFAULT_PROFIT_SPLIT = { founder: 40, investor: 40, coreTeam: 9, companyCash: 11 };

export function normalizeProfitSplit(ps) {
  const src = ps && typeof ps === 'object' ? ps : {};
  if (!ps) return { ...DEFAULT_PROFIT_SPLIT };
  const out = {
    founder: Math.max(0, Number(src.founder ?? DEFAULT_PROFIT_SPLIT.founder)),
    investor: Math.max(0, Number(src.investor ?? DEFAULT_PROFIT_SPLIT.investor)),
    coreTeam: Math.max(0, Number(src.coreTeam ?? DEFAULT_PROFIT_SPLIT.coreTeam)),
    companyCash: Math.max(0, Number(src.companyCash ?? DEFAULT_PROFIT_SPLIT.companyCash)),
  };
  const total = out.founder + out.investor + out.coreTeam + out.companyCash;
  if (!Number.isFinite(total) || total <= 0) return { ...DEFAULT_PROFIT_SPLIT };
  return out;
}

export function calculateProfitSplit(margin, installment, profitSplit, coreTeamEnabled) {
  const marginNum = Number(margin) || 0;
  const installNum = Number(installment) || 0;
  const remainingRaw = marginNum - installNum;
  const cfg = normalizeProfitSplit(profitSplit);
  const rawFounder = cfg.founder;
  const rawInvestor = cfg.investor;
  const rawCore = coreTeamEnabled ? cfg.coreTeam : 0;
  const rawCompany = coreTeamEnabled ? cfg.companyCash : cfg.companyCash;

  let founderPct, investorPct, corePct, companyPct;
  if (coreTeamEnabled) {
    const totalAll = rawFounder + rawInvestor + rawCore + rawCompany;
    if (totalAll <= 0) {
      founderPct = 40; investorPct = 40; corePct = 9; companyPct = 11;
    } else {
      founderPct = (rawFounder / totalAll) * 100;
      investorPct = (rawInvestor / totalAll) * 100;
      corePct = (rawCore / totalAll) * 100;
      companyPct = (rawCompany / totalAll) * 100;
    }
  } else {
    const totalTwo = rawFounder + rawInvestor;
    if (totalTwo > 100) {
      founderPct = (rawFounder / totalTwo) * 100;
      investorPct = (rawInvestor / totalTwo) * 100;
    } else {
      founderPct = rawFounder;
      investorPct = rawInvestor;
    }
    corePct = 0;
    companyPct = Math.max(0, 100 - founderPct - investorPct);
  }

  if (remainingRaw < 0) {
    return { margin: marginNum, installment: installNum, remaining: remainingRaw, deficit: Math.abs(remainingRaw), isDeficit: true, founder: 0, investor: 0, coreTeam: 0, companyCash: 0, pct: { founder: founderPct, investor: investorPct, coreTeam: corePct, companyCash: companyPct } };
  }
  const remaining = remainingRaw;
  const founder = Math.round(remaining * (founderPct / 100));
  const investor = Math.round(remaining * (investorPct / 100));
  const coreTeam = Math.round(remaining * (corePct / 100));
  const companyCash = remaining - founder - investor - coreTeam;
  return { margin: marginNum, installment: installNum, remaining, deficit: 0, isDeficit: false, founder, investor, coreTeam, companyCash, pct: { founder: founderPct, investor: investorPct, coreTeam: corePct, companyCash: companyPct } };
}
