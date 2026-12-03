export type Compounding = "semi-annual" | "monthly";

export type ExpensePeriod = "monthly" | "annual";

export type ManagementMode = "percent" | "amount";

export type Unit = {
  id: string;
  name: string;
  monthlyRent: number;
};

export type LoanTerms = {
  usePrice: boolean;
  purchasePrice: number;
  ltvPercent: number;
  amount: number;
  ratePercent: number;
  amortizationYears: number;
  compounding: Compounding;
};

export type SecondLoan = {
  amount: number;
  ratePercent: number;
  amortizationYears: number;
  compounding: Compounding;
};

export type Inputs = {
  units: Unit[];
  otherMonthlyIncome: number;
  vacancyPercent: number;
  loan: LoanTerms;
  secondLoanEnabled: boolean;
  secondLoan: SecondLoan;
  expensePeriod: ExpensePeriod;
  managementMode: ManagementMode;
  managementPercent: number;
  managementAmount: number;
  water: number;
  hydro: number;
  gas: number;
  hotWaterTank: number;
  otherUtilities: number;
  insurance: number;
  propertyTaxes: number;
  repairs: number;
  targetDscr: number;
};

export type Scenario = {
  id: string;
  name: string;
  inputs: Inputs;
  updatedAt: string;
};

export type Store = {
  version: 1;
  activeId: string;
  scenarios: Scenario[];
};
