# Ontario DSCR calculator

A browser calculator for the debt service coverage ratio on an Ontario rental property. Enter the rent roll, vacancy, operating costs, and one or two mortgages. The ratio, cash flow, maximum loan, and a rate sensitivity table update as you type.

Numbers stay in this browser. You can keep several named properties, reset to the sample triplex, and export a CSV summary. There is no account and no server.

## Run locally

Requires Node 22 (see `.nvmrc`).

```bash
npm install
npm test
npm run dev
```

The dev server is [http://127.0.0.1:43123](http://127.0.0.1:43123).

`npm run build` typechecks and writes a static site to `dist`. `npm run preview` serves that folder.

## Mortgage math

Canadian fixed mortgages compound semi-annually by default. The effective monthly rate is `(1 + annual rate / 2) ^ (1/6) - 1`. Switch a loan to monthly compounding to use `annual rate / 12` instead.

Check figures for a $1,000,000 loan at 5% amortized over 25 years:

- Semi-annual compounding: $5,816.05 per month
- Monthly compounding: $5,845.90 per month

DSCR is annual net operating income divided by annual mortgage payments. Cash flow is NOI minus debt service. The maximum loan is the largest first mortgage, at the rate and amortization you entered, whose payment still meets the target DSCR (default 1.20) after any second loan.

The ratio is red under 1.00, amber from 1.00 up to 1.20, and green at 1.20 or above.

Property management as a percent is applied to effective gross income: rent plus other income, after vacancy. Dollar expenses can be entered monthly or annually. Hot water tank rental, water, hydro, and gas are separate lines because Ontario landlords often pay the tank rental and water while the tenant pays hydro.

## Cloudflare Pages

Connect the GitHub repository the same way as [vlmaevskiy-bot/rockies-road-runners](https://github.com/vlmaevskiy-bot/rockies-road-runners), which publishes to [rockies-road-runners.pages.dev](https://rockies-road-runners.pages.dev). In the Pages project:

- Framework preset: **None**, or **Vite** if that is the closest choice
- Build command: `npm run build`
- Build output directory: `dist`
- Environment variable: `NODE_VERSION` = `22`

Node 22 is also written in `.nvmrc`. The build is a static `dist` folder. The app has no client-side router, so Pages does not need a SPA fallback.

Pushes to `main` deploy automatically once the Git integration is connected. A private GitHub repository can still publish a public `pages.dev` site. The calculator does not send the numbers anywhere; they remain in `localStorage` under the key `ontario-dscr.v1`.

This is an estimate, not lending, tax, or investment advice.
