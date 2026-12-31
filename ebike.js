/* FieldHub — v185: E-Bike Project (loaded after app.js; uses its globals sb, state, toast, openModal …). Needs migration_85.sql.
   Pages:  E-Bike Dashboard (executive) · E-Bikes & Issuance · E-Bike Repairs · E-Bike Billing · Savings · E-Bike Access & Settings · My E-Bike
   Who:    Super Admin + Inventory Coordinator manage everything. Courier Supervisor manages courier bikes. Admin reads all.
           Area Incharge / Regional POC / Coordinator read their own regions. Anyone else only with a scope given in
           "E-Bike Access & Settings" (pages, regions, cities, riders / couriers, read or manage). The database enforces the same rules.
   A bike can be issued to a roster rider, to staff not on the roster, to 1 or 2 couriers, or be kept by the office (no login needed).
   Riders who have an e-bike see "My E-Bike" with their existing login and can report a fault.
   Billing: one bill per bike per month (amount + KM). Savings compares it with the fuel cost of the same KM (Rs/km from Fuel Trends,
   or a rate typed in Settings). The database keeps a log of every change. Excel uploads are read in the browser and never stored. */
(function () {
  'use strict';
  const esc = (s) => escapeHtml(s == null ? '' : String(s));
  const fd = (d) => (d ? formatDate(d) : '—');
  const fdt = (d) => (d ? formatDateTime(d) : '—');
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const thisYm = () => today().slice(0, 7);
  const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const ymLabel = (ym) => { if (!ym) return '—'; const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }); };
  const n0 = (x) => Math.round(+x || 0).toLocaleString('en-US');
  const n1 = (x) => (Math.round((+x || 0) * 10) / 10).toLocaleString('en-US');
  const n2 = (x) => (+x || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rs = (x) => 'Rs ' + n0(x);
  const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
  const lc = (s) => String(s || '').trim().toLowerCase();
  const role = () => (state.profile && state.profile.role) || '';
  const full = () => isSuperAdmin() || role() === 'inventory_coordinator';

  const USE = { home_sampling: ['Home Sampling', 'n'], courier: ['Courier', 'a'], other: ['Other', 'x'] };
  const ST = { in_stock: ['In stock', 'g'], issued: ['Issued', 'n'], in_repair: ['In repair', 'a'], retired: ['Retired', 'x'] };
  const FST = { reported: ['Reported', 'a'], at_ho: ['At H/O for repair', 'n'], at_factory: ['Sent to factory', 'n'], repaired: ['Repaired', 'g'], irreparable: ['Could not be repaired', 'r'], cancelled: ['Cancelled', 'x'] };
  const KIND = { rider: 'Roster rider', outside: 'Staff not on roster', courier: 'Courier', pool: 'Kept by office' };
  const FAULTS = ['Battery not charging / low backup', 'Motor problem', 'Brakes', 'Tyre / puncture', 'Lights / indicators', 'Display / meter', 'Accident damage', 'Charger problem', 'Other'];
  const EXP = ['Purchase', 'Repair', 'Registration', 'Insurance', 'Accessories', 'Battery', 'Other'];
  // v187: the two logos are inside this file (no separate picture files to upload)
  const LOGO = { jbr: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALUAAAA+CAIAAADiRs3lAAAnA0lEQVR4Xu19eXBcR9Vvd99tRiONdsnS2JIX7bZs2ZG8yXgjm2UnJgkUiZMQCirkJfWKwANema0CVcA/L6lQLIEE3geExISYbJgYExInXrCFY9mWJW+yLMuWZO3LaJmZu3T3q75n1L6W5S2foeoRHVyT0Z279jl9zu/8zukL5pyjKZmSKwiZGpkpuYpM2ceUTNnHlHxUmfIfUzLlP6bko4o6+YGQ0+D4f8VXzxbm/qi4n+ObL34HwfK3+B+ePb0Jk9jPI/Kn8e3e80/Jv18miy98XJlImAJ1P6U4iNsIOQiZtgU7iF/dQxhCtvtPbhHf3J+43BOEMWSJwzll8ctxxBxhDNxxEBcHMOYwRBliFFFxuCvjRzOZlsuNILZt//sH8T9YroY/pJ2InVxDYIw5iMWQTRHSNR0hFle9UBd1EKeIUsQdoVEu/hLkCmVYbLHd7a7yqXBHuoowwgoRXspVPCHYMU2sqghj27Iwxljs555K/CqEu0IIwRgzxmzbFnu5ZmG5Bqdp2n+wtv79gq/Cj8GkF6HE1bL7DTkYxYSOWQLH3DQVw8cxw0ihiDmIUHEEURBT3U/sbpHbEWKKa2xjyNaQRpDjEwGOECRMRFgKxoxSoihufBEOQ9iE8CrxeAPWIDZwzhhTFIhycXEchxDCGFPVK8TNKblBucY4XnQvGCGCTIwau886AZ1jlsAVEQtsxeGUUsYxdwimAqdgjLhKMUEcu//zblcY5hhxXdUcXJiYrbpuRsFEEUYi/JFt27qqcMRjo9GERD9CqK+nx7Lp0NBQJBJRVVVRFM65z+cLBoO6rvv9foyxqqoYY0VRML6axU/Jjcpko3kpfhRIwD1rDKFuZH71lz+4wCNRwnSOHWpRTPx+A1ki/FBMOGZM+AOmMIJdX8Kx2E4JQ1xsURjRGCI2D+lJP3zkf870pWNEsHBMhFFHwyoiAtwghFSO2lrO1tbWnjh1su7w4fPtbe3t7bFYTFGUxMTEUCiUm5u7cOHC/Pz8oqKi0tLS5ORkx3Gm4svNlWv5YS68AXJRqomYjbSzo31jaT4rgWgidviijoWx5dPE7BeWhJEINxwRDkYV38LceEE4UhhTGdIo4cNh5NMdEYOY6iZDqiK8CULIQnygv//grj2v/fHVvbt29w8NRiyTxk8oZGRkpKurq66ubseOHYZhhEKhO+64Y+PGjWVlZSkpKeBLbu4wfWxlMvtw09qLCSpHCkZEaFFsDPj9PME/Zo8whhQV+xTFYZRjYQ1gEZAJuwYhhGPxnbtQE7Y7hCh+w3Ysh1OCkYLG4QaliGGika6e7le2/GHLr39z6tgxIsKVwjgTcNWNHQCYmJvCUFdOuvLee+/dfvvt69at+8QnPjHlRW6WTGIfF2FpXMPCM2Ai5rjQNeaWHUOIGT7DNE2hW8zZOH6cIGAcF+kTcCmYjUQjKZrPcRxVI4o4t4Ah2M1Kunv6Xn755eeff76ruVUjqsNEVqQQ1wo5B8cAOS2AU0hhMMYNDQ3Nzc1nzpzx+XzLly+/WQP0MZfJ89uLCARy3PFMV3gBLtJWoqmmbRONOJQyjKiKo8zmWGShWCQ3IhX2OnkiIk7chRCEgr4Ebto+oiqcCbPjnDBxcsRR3cGDv3nxdx2tZxnn4ywHpowSQgCZKooC6YnMvFRVBXcSjUb7+/sFWvYQJCI4Ugr7gziOAxYGSRBYgOMI2GO7Erfj8Z+8v8anjOvDTNOUf8oTSntijMF1bdv2ngqOhUtffgMgcCDsJr/DSSilcKvgO73pp5cfkrNI+trL7/B65Ir4QzwExIjxR8buBhdbuMoW4BMgKNIZSVR8qsO55aiEqESlnHGKKecix3XPEGdghRB7dDSJ+XDMVgLk4pU4H+offOeddzrOtyFF4ZZtcwFKKKW6YWRnZ6empqanpzPGOjo6+vv7Y7EYZDSgUcMwpk2bVlNTs2zZMuJmQ5Zl6boOfAmlFMwLkh05NMCpYIxBDd7ARKkwSsdx5CHwK2y3bdswDGDtJOKB8wA9Ax6OUirPKYOjGA1XpCkQQuCuwLjhEOFf3XwN7gHCKzwFPI58Cu9Rcm7Ao8ViMb/fD0wBXHfCsVeXa+HTS0UkGhwR5jIiDBFEFM40jjK4MidzeoovgC3Hr2gqUSzHpm7IAOQRNybX4ByCqKJkkYRk1XeRgxNJMa+vr//ggw+s8DBSFZd8Q1hBPsO4++6777///jlz5sgZ09HRsWvXrq1bt7a3txuGiHSqqtbU1DzyyCOgaYyxruswe2RUki5E0zTLpeA0TYNfDcNACEWjUYwxKBiMAFQFXgfyZ1AMEC1gfKBLxpiu64qi2LYN3g4YGrAYuCtpBPImFUWBM7jBWrhGqXi4W7gTeQa4WzB9uDHvIbZtc851Xbdt23EcwzB8Ph8YMSHEsixpiNcpk9vHJeg/7jekHxFPgzn4DmECKsUl2Xk1VSsKMvJVZhtcVTCnAnwKBOumLW6uy93sFxMHowhihs2CWoI4qeMgd+owx6k/erSzs9M1orgnt217yZIlP/jBD/Ly8uRENE2zpKRk+fLl999//1tvvbV169aTJ08uWLDgsccey87O9nJotbW1Bw8eHBkZCQQCpmlyLiyjrKzszjvvhPGVsUNV1cHBweeff350dBSsUNO0rKys1atXl5eXg2rl5OOcNzY2bt++XerScZxAILBkyZJFixbpug5kLkz9cDhcX1/f1dV17ty57u7ucDhs27aqqj6fLzU1taCgoLi4eO7cuampqdLOQIvSNDHGnZ2dW7ZsgZgCd4IxzsnJuf322zMyMizLOnny5J49e3bt2jUwMAABqLS0ND8/v6amZvr06WlpaQgheORYLObz+T66fbhshCeyuBBFMKjj5RSKxT+ECSPIwsjvIMMhub7UGShFI9TnugKiKwxxASoQV4TJC1/gUu6YuuUbRSMqp4J0I9hFqChmWb0DvbFYRMAXjBVVobbDMb+lalEoFJK+XVEUwzCAIgsEAiUlJQ8//PCPfvSjDRs2FBYWghOWrru7u/vFF19samoyDAO4E03Tampqqqurk5KSJIgBNe/cufOFF14YGhoCzMsYmzZtmq7rZWVlMInBLYHTfumll37961/DbnC5GTNm5OXljY6OpqWl6bruOE5DQ8PPfvaz9957zzTNSCQCBgpBBFyXZVlpaWmU0tLS0scff3z9+vWJiYkSecBp4bO1tfXpp5+ORqPgk8BSa2pqli5dSil9/vnnX3rppZ6eHoRQOBwmhBiGsXfv3kAg8POf/7y6uvrb3/72zJkzExMTMcbXbxxiVkxuR5f2pIJxAIpwkYRgysF5COQqSHEBMFVENMQMpAjyAxMmrEjsCZ8AV6iITogiqiEkkmJFHO7GFs4QtxzhFeNh0nZEAYbgrq4uicKkb4BhAnhRUFDw4x//2HBFOlJd11VVXbBgQUpKSiQSGR4elkGhoaHh1KlTFRUV4O1VVeWcm6a5devW1tZWuJamabZtd3R0tLa2jo6OgjEBIIApuH379qGhIRg9MB2fz5eWlgZuIBaL7dq16+GHH+7t7dU0DfAB7CmxTiwW0zSts7NT1/V9+/Y1NjYeOHDg0UcfnTNnjqZpstIEcEHX9XA4HI1GVVUAMrjJcDi8b9++Dz/88MUXXxwaGgKbA9gRjUYJIdFodHh4eNu2bSdOnNi8efO6detSUlKu03PEH+2ae4+nu+7scf8pHKmMEE4U5mJPTqiuxQg2hcZVBykcKxQRkwprgH98/IvjnsdPscqQQjSxHXOHUddh6AmJAcMwNKJCuUdVFUb53t17/v73v7e0tMj5B64bYCnE2mAwCAACJrREHllZWUVFRTBjJIrs6ur65z//CYYIgjFuaWk5fPiwhJagzlgsVltbe/ToUa8dUErPuCJxLlyxqqqqpKSEUgrQtbKyEkCGTJcADIHzAEgBjwCHDA4O/vKXv/zmN7/Z1tZmmibsACYlzUtmYaor586de+65537yk58MDQ3B01mW5c1iAAlFIpHjx48/8cQT27Zti0QiEyreV5dr2YfwF/F9gAgfT0PE8AHqpIQNYfMCj7ajcDsaabX6m6P9bWikjY+doYNnaLiFDja7n2douJUNdthhAVRF/hqfUoqwNIRVnJmdbfgFniIIaaoAgIijCxcufO5zn/ve97730ksvHT16tKenZ2RkBKY4AHv4MqGyD47EMIy5c+cmJSVhjB3HAd309fV9+OGHkUjEGy/q6+sHBwfl1JRh/ujRo/X19XAsKIy7OBrMC3Ao3MyCBQvS0tIAuCCEAoHAHXfcIfMjaXkyuZU5BShMVdVIJFJbW7t9+3Y4OYBiQMRedyKz3FOnTu3fv1+ib/CpEHwlPwSY13GcaDS6efPmnTt33tCKhSvlLy5ycL2Dyw8QRYQCoTZEsM0dqrg8lWCuiKWwU7GePzXuylESSMRKEPmjGmUOxQIIQP4iPjFmDlURzuL+zy+5fYaRijjHXCiMifiEVVWrWrK4vLz83QudooBLhQkJFSrq6Ojoli1bXnnllfz8/FWrVi1btmzWrFlpaWkZGRk5OTkwuDIjsCzLMAyZfSxbtiw1NbWrq0u6CsZYV1fXhQsXALWByzl48CDwGRLBgDENDAwcOXKkr68vNzcXXL3jOHv27FEUBUAoSGVl5dy5czVNGxkZgZyIEHLvvfe++eab0WhU0zQAJT6fD8KZbdt9fX0jIyOQB0FyIYqRfX2vvfbawoULq6urJ0x0mR6DawGTBTNSFCUnJyctLS0pKYkx1tPT09vbOzY2BuwL2Ktpmv39/U899VRVVVV2djY8i7RRCdomyKT2ES+dSM8hEpZxNkRYBUaUICyyO/ETx6gvNjzW1tQUY4bJVEVxKDUJJ4bmuEMMBisGglKd4xzq/9Ti1ZmIGS4sRRwRYEURnZmX/4lVqxqPNvR0dorUUTgV1bHjgYBS2tzcfO7cuVdeeSUnJ2fWrFlFRUULFiwAc4Hc0jRNQCFyHufl5ZWWljY1NUmuCeyjs7Nz3rx5sH80Gj169Ojw8DBEKxh02Spw9uzZtra2adOmwdhRSg8dOgTpMTxaMBgsKSnJz8+3LAuQCgS+2bNnl5aWJiUlFRUVzZw5MxQKZWdn+3w+0zQHBwcvXLiwffv2vXv3SgINnFxjY+OxY8fmz58vTyX9AWSzkiLz+XyxWCwYDC5fvvyee+6ZP38+pGnt7e179ux59dVXOzs7ZWxSVdU0zebm5nfeeeehhx6a0BpxQ/Zxw6IQZJlR1RFu1lJ4DFPLZdBEOVa4INcNCNTKEMc25pbYJBIZhQvPIn50WdSM1LRb165tqK9/7+/vDg+FKaPYiVsYkKTQE2TbNlDpO3fuDAaDy5Ytq6mpWb58+bx582Biwc7wGOnp6Xfeeee7774bDodlwnLhwoWWlhaZHRw4cKCpqQmwgrQMSTiePXu2vb29qqoKPPnhw4dPnz7tHSNIo9LT0wH3SBKioKDgu9/9bigUKi4uTkhI8IYYjHEsFquurn722Wdff/11mMdwRYAL4XBY2oeXLAbTB9M0TTMxMXHjxo2bN28uLS2FCaBpWmVlZVVVVUFBwXPPPXfixAnJwCKEhoeHt27detddd6WkpFwPELkW/rg+IcjleRQlxumIFYsp3NEVk3BbdI5xGzEHc5uLUoqlIFsEKszc9CXeXeiGMYwwdZzFixc/+eSTn7zt1mBKsutcuCZIlEtQHmAxGI7BwcHt27c/9dRTX/3qV//whz9YlgWw0QvrVq5cmZubC48Cc3FkZOTkyZPhcFjX9bGxsW3btg0NDUkNeSsDlNL+/v6mpqbR0VHOuWVZb7zxhsQHwEOkpaXNmTMHjAM0BN8DgcDGjRurqqqCwSAkpVIg31myZMkXvvAFgDUS7VJKBwYGYrGY5MjhYSGRBqUCGEcIVVdXP/bYY3PmzIF9JAsQCoXuu+++z3zmM1lZWZKJgascOHAA7FtyuHKeXC43xp9eSSgVjT9MIUTBDCmOih0iNCoqLFDDxQLdUtEcojCkQLFeWAV2qdhxFl9VVI74osrK/71586LKynd3/O1g7T9FCNB0aHeFkAnqgRRU13XGWDgc3rVrV9iVz372s5mZmZLoNE1z2rRpZWVlzc3NEsM6jnPs2LHm5uZbbrnl3LlzDQ0NAOzhKBngAW2Mjo7u3r377rvvLi4uHh4e3r9/v4R44PCLi4tLSkpkeUiGfMmlQjTp7e2NRCKAc4PBYHp6+syZM1esWFFcXHz06FGJZiilsVjMsiwAQNKsJR0CBAzGOBQKbdy4sbKy0jAMmXtL283KytqwYcOePXt6e3ul4oAGPHz4sHSH4Lqu1BFxE+wDc+QTdkEVB2kKUlU95tgccZVjn4NVxDFVEGacCDKecKwx7hoIxSIuia7CuH0Ij06JrumavqCiIi8v75Nr1hzcJ/D8oSNHRsZGIXmTXhGSNzmsiqIcPXr0hRdeyM/P37Bhg5wTAEeqqqrefPNN2SHAGDtz5syxY8duueWW5ubmgYEBMB2A+mVlZcFgcO/evbJhsa6urqmpqbCw8OzZs729vVJznPNAIFBZWQnoBOY3eALG2OjoaEdHx1/+8pcjR450dnYODQ3B3aqq6vf709PTMzIySkpKGGM+nw9uAKwfyDRJyoEKIRWCT7hWdnZ2eXm5TOzBCGTxklI6Y8aM4uLi/fv3A1aFjD0hIeHkyZOyCuO19cut5CbYh8IRjjipeoKBsDMW5cjxEU4VVTdUHKOqoEcEwmCqajOOMUniOEh0H7SdilZWwa6KeYIxcVuEOKeEKBlpaZmpaRXz5t92221tHR1nz7UeOXLkwIEDJ0+eHBsbwxgDrAOKDL5rmtbS0vLqq6+Wl5fn5+dDnAbGcOXKlcFgcHBwUGYoPT09TU1NXV1dx48f7+/vh5AEHWjr169PT08/dOgQ5MAIocHBwYMHD65YseLIkSOAY2AoOef5+fmLFy/WNE1qEYojY2NjTz/99Ntvv93d3d3X1wflFVm8lcA2OTk5HA57eQuwUWmCsplBNr5APEIIpaSkAN/q3VnqG1i1zMxMgKISTXPOBwYGZJomH2TS4HAz7IORedNnLyuZXzwtT7eZiDEKjjkO49SIV1ZEJsQIsamNMUnDRraWpLl+gwrzwJQzVWTQwl4s09R9hgg9lBGXDi8oLp5VWLAgXLF+/fpoNNrc3Lxv375du3YBYyFnJGMMRrmuru7QoUP5+fkwKKCtBQsW5OfnDw0NQTYIUePChQttbW2nT58GuwH7SE5Orq6uTkxMzMnJaW1tlUNfV1fX3d19+vRpL1IxDGP27NllZWUQlSTX2d3d/Z3vfOfNN98cGBiQDk8yp2ABhJBhV0AxMl2ShUBJbHiruJIiwxhnZGRIJhAMVNIegNgCgYDf74fDgdGBGqQsTauqKkkdaXZeuWH7kOAZjfs6jZMUR12YObPcmOU3RD8HRbZiGA6y3CZ1ATqAWRe1OkQMhPwiRRZGo2BCkYg04BwV7NbQOXIsS9N1t2iDHSpyCuAqKKV5eXnLly/ftGnTmTNnfvrTn/7tb3+TUQYU39/ff/r0acuyfD7RggQjSAh5+OGHgQmV49jR0fH22283NjZKIgFgTXV1dV9fX2lp6ZkzZ0BJjuOcOXPm9OnTdXV1EsQQQvx+f2FhYXp6OihV1nL/+Mc/vvXWW319fTB3QT1QUAVCT1GUWCwGTsWLvsF04o37nm4E27aBcZHFPyDRgbMBWAoGChk7BBrTNGOxGGyH5BlsRRYWYAt8Tpri3rB9XC4KRz6k+B2SgFgAIV2UajS3xCdqLIJXE7VfwZCKgQIo6ogKnFuTEeSHmFjueRlnmkIQZYRxZDtIE3BVUVVZT4bR9Pv9BQUF+fn5c+fO3bRp0549e6DGITszwuEwVClhIMBWVq1alZKSMjg4CDiUUlpfX9/X13f8+HFKaUJCQiQS0XX9oYceSkxMjMViCxcufPvtt2XK0N7evmXLlhMnTkh9c86DweDixYtl6gGnbW5u/sUvftHb2wsuATx5YmLiypUrN2zYsHTp0lmzZmGM29razp8//+c///mNN97o7++HY2Ox2NUXZ4C/hLjZ3t4OZqeqqqzde4mN4eHhnp4eSIUASjuO4/f7U1JSwNVJCv9KKcxNsA+gzLCY/IpoHsNCwfGmwXH4LdKXOBB3/wOLmNzg4vL02KSWoqgaVk3bOlZ3ZMvvX/r0pz9dNLc0NSvTdGxD1bCHCgRL1zQtNze3pKTk0KFDEn9JIlV6e/nkhYWFc+fOra2tBWCLEAJkAM4jGo3CFHz88ccxxunp6eXl5SkpKVCEI4RATS4SicgwoSjK9OnTlyxZIqMDJLcffPDB+fPnFVdAnYZh3Hfffd/61reKiopknS85Obm0tHTNmjWMsV/96ldwEm/D2CRT0fVDMks/f/58Y2NjeXm5qqoy0MAkgUt3dna2tLTIR4NjdV0vLi6WIPcqye3F2sp/RyhGtsYjKo0hHsPIJMzSWUSxYwqPEholdAzTUUSHER1B4vsYpsMIhREzxxuhVYR9ik7c0u7hw4d/+MMf/ub//tdDDz308ssv//PghwxxCDEyQMIX27ZjsRg0wsi4C+R6QkICuFwIJRCbFUWpqqqSzXmy1C4bbYAmz8nJAdUWFhYuWrQobtWuRQJchQNVVQ0EAgsXLszJyZFjDc7m8OHDfr+fUirnemZmZmVlZVFRkewSAiIOIGRXV5ff7wdnI53/pOItnXDOBwcHX3nllfr6eogyMEQQvBBCAwMDb731VkNDg7dbEcraVVVVMs3x0iqXy03wH5SgIWydDF+gmPocpGNBUdhIoMv4qqdxqiO+FM+l1BWbFQWz0pFPsR0smpSZ7didPb3/9dvfbt/xV+bYTrezefPmovnz/tfXv7Zo/oKsjMxAICCzO4TQ6Ojovn37oG4CnhOwQlJSUkZGhuzgkgr2+XzV1dXPPfecTBZgOoIWQT2333677AqbOXPm2rVr//GPf8j95dVBE6mpqWvWrPEGF1UVpSK4N8nWQHyR1Cr4GKDLIM0+cOAATHHAFlehNSXNCndOKd25c2coFHriiSeKior8fr8kf9va2nbu3Pn73/++o6NDhjkYikWLFoEb88qVinY3wT4cwpo6z8VikX9wHZuWphlYwyZlnHCxfkpwHm61BvCpKKqILvgMJfDQstsqp81JICKnVYnS093+f55+Ztvbf+EYK0gxqelQdOTw4Uf/x2OV5QtKiopnz56dnZ0NU3NgYKCtre2vf/3r8ePHZUyBL9nZ2QsXLgTAJV0ORN9FixaVlJQ0NDTA0EhwIKmniooKv98PET0xMbG8vDw9Pb2np0dy7XBOKP7NmDGjqqoKTgWcGDCYCQkJ0mlBmBsdHW1qaurv709PT5daiUajPT09zz77bDgchkqKF35eSSako7Ztv/baa8PDwytXrpTNLm1tbfv379++ffvZs2dlh6JsQHnwwQdlF5KkUL19VV65CfbBMTJV1hru1izEHZupKlNRRKx5YD7RRsYUt59IZDFi6RR0a/J0R78bO6LAxzlyuDU6dqrx+O7du7s62hEVt6UhhWBOGTMjkX379h06WAe6gZQM2CeolHrp1GAwuHr16vnz5wPTKkcTDsnIyLj11luPHTsmq1bASYBjLywsLC8vB4ILongoFCorKwOkKWGHxHoyuHi7ywzDmDlzZkpKSnd3Nww0xnhoaOi9997LyspaunRpUlISgIO2trZt27a9/vrrgB/9fn80GoW890rGISsAUtmqqobD4T/96U87duzIy8sLhUJjY2MtLS19fX1wKomv4U5WrFixdu3aCX3UEvpcZ3wR031C8XacARfNY2I5Ao+veoKuMrGo37H9mkYMTdRcCLIx5kSMsqDTRR+hoFHdk1KGiJ7gHx20bBXbomrLEFH1pCSfz5eXl3f69GnVFlSGeDDRjiiWhnMmGGUI2LJvgxACJCM8HnDtixcv3rhxo/QBkBLLdbmapq1ateq3v/0tZDGScQLMeM8992RmZsKMh5HNysoqKyv74IMPpM+XCDE5Obm8vBxaTwCvSJ9UU1Pzu9/9rqenR7aeQ7/qM888U1BQMG3aNFVV+/v7W1tbz58/L9fvRKNRL0sxqUizAOcHdga52+jo6KlTp06cOAGjBHsCMwsxS9f13NzcRx99FEpRklP3gqfrtA+BD+K2P24XYqXTxeX8RPATCcIlJigKLMnWDJ2KNze4BVmOtHhEcdXnXhfW5AEzHHXMBF0R9TVkI10TFkDwkk9UfzNglBQWvPPnv7a3novZpug/VHRRxRWtIPFlI16OHKayDPCLFy9+5JFHKioqvIsYpOYwFpM7FAoVFBTU1tZ63xaBEEpMTLzrrrt8Pp88IdhHUVFRamoqKFu2B3POU1JSli5dCmFL3gYMWkFBwaZNm1pbW4eHh+X0dRyn1xW5UgEcFfA6AwMDskMdNAc2LWvR4Ay8/kNRlIyMjGAw2NraKjN2uAHZCgOEOoxATk7OV77ylXXr1nnbWq+evFwjf4kbB6yLdFdpu5ZAEv0JuqJbNlU1TbQSuu2QYqmLeMNHfAkBYZyIptT4n1S0Arnd+lxs1znWEdaYWJbt3qOwKlXVl1Qt/trXvvbMM8987vOPhKbPIEBIuyeR1Q35/g/YqOs6gPbVq1d/4xvfuPfee2Vj+uVCKc3KyqqoqJAlUwguUKDJzs6WKxuAS1UUZd68efPnzwc1Sy6LUnrrrbcCjeFVhgwomzZt+tKXvgTcv0wopInL5SqJiYlf/OIX8/PzAS1B6LQsyzRN2f4I9gqnkowq+IyCgoKvf/3rGzZsgPQHri5ZDRh6GI2FCxc+9dRTDzzwgHfP65ErrG/wRiLXATjjLcqmaY6OMqYxJBJSxbGoqumC0YJ2w+v4VBjSbRakGonZ8RXZlLn9d0jFZHpOKH/DjIr589d88pMHDn5Yd+jIsWPH+vsEQpQY24vwExMTKyoqampq1q1bV1RU5O38uFwURUlLS5s3b56madDNKjFNVVVVIBAAHUieEWNcUlIyf/78ffv2QekVNBQMBtesWRMIBLydGRKlWpaVm5v7xBNPpKamvvPOO++//740ZSDrEEKhUGjOnDmf//zn165dW1dXB9YAHoUxlpKSYlmWdE4wN2xb5D7eZCQYDK5cubKkpGT27Nm7d+8+dOiQpFllwj9jxozbbrvtU5/61OLFi6F3WpaXr0euik9lZdVd8aCJf6w0PTSos4iGLAU5ok5LNS5WzCEXewICvfqn6BxiNNeXmMRVXeBTYfNuQyrVsGLZFsZaKC/v3umh1beu7e3pHxoaamyoP3XqVGNjY2dnZyQSMQwjNzc3FAotX74ciNSUlJTk5OQJ6y4vF8aY3+9fvXr1l7/8ZcuygMmGvGPDhg3JyckwCyVkQQhlZmauX78e1iLIBsTk5OTVq1dLoCrXMMLhMLlnzJgBSxbOnTu3Y8eOU6dOtbS0qKpaUFBQVVW1fPnykpKSpKSklJSUJ5988oEHHjAMA6qMhJCcnJyCggJ5/7L6CMwetKFASj82NrZixYq5c+c++OCDtbW177//fkNDg+M4ua7ccccdBQUFs2fPzsjIgIWG0qNcp0z+NhW5RNtt63JPxREizEHobN8FFjCiXIRDhSC/6nMcy0aMkmvZxbjViGquqjMrNkdPS0IEm1yUcjXRaDbe7CCSGkdU9OLa4lR0eACCg9GB2kdSUhK0FcoqieyRmVTk1Ont7QVwB46dMZaZmSlXKoC+ZSuaZVlDQ0O6rssaLOeiu0JakrdyEYvFoMgCNwCRYmxsLBqNwrIov9/vc0XXdQhbwJHLuAkiC8KAnQ8dOrR69WrTNMHHgL+5++67v//971dUVMBzMcb6+/uHh4ehSxk+k5OTYcSgKCPbRK5TrpHfCoQIqFIUTYhKrcL0XMCqwmYYVbHGVYcTLN7N4NbhrvnpICZWQugJCe65Rc+IK7YLxWExDEMcmtoJBFRFzczMlJF+QgYIg6tp2jVfKyU7M8AaJlSkvE4eFAzeHqrkXjYFBlrmxpAywAmlcZimqWmaYRi6rkMkmlTAFMDlwEkABXubAiUugTgl+WKxMtldiAWtUhgLojYzM9PrJ8B0DMOA6hKk7hOaT68iV8QfyviCSnhhVDyhUXSOxMJpgTncN8q59RZRP3PfM0dg7dzVPxVBf3GMNEypKNiJNhB3pa1wA4rrqMTZ3BK/w1i8Z04GVC8KmdCZ5009rqQMr014F1N5+3qk//DSRxD7Yc2BJEDleloJZaDBB1QC9+At7XoXT09YKi3dlTdbhnIM2IemabCkSq7vhUo93IN3Sbe3tiDnErB2Xh95PXLl/lO3bwfe+iIqsu47XmCToenCzuGNDGBGDPiQ6/rEDGscq+Pn5wjZTLzBUryWzhXwt1h4FrFUAjbKkQWfLBvzva8/uFKT3ASRSQfoG2a8TERlRd67Vs/bEARzHU4iWwW8C+TlulkJBuFCsA+oH04OBIls8IGHhdkv+5ClU4l72fG1n0C2ymvJqhCMlWxWkuv9wb1JzvA65arxxS2vwtpICCju23zijsWNDULcFXSTz9fJJ/F4RztRFFi2iRXVfWuZK/giY+HaaLyI540p3u/SVcqNV7cSqZgJDbpXOly6ELls37v0SD6gl2WJP4drAXJNubcZ2CtgE16H7z0ETAfil7f/FM4Alnp538aE+Ctbca90D1eRa+CPOKs1/hIQAATx5dbjxnGRar1+cSsy8brduOXJ84yj1Os/3X+aSIggo553jYzs+IIlDtfpNT+aXME+4kwnzOe4xDGpm+sCPId12+PT/roFEhV3bXeccxu/ykUvNYGA+ZiJl62HQJaWlvboo49K3ArRpKKiIiMj4186NlfMbyWzDjbieEKM+yKyuGsB+4h3hV2ngO7dl0TA4SJJcb/Iswn7GN8NVlB93MQ0TUiA5YPL1Z0TGP0bykduVCbxH+AV4m8BAT2JRtG4T4kv0YbtbtPYDYvnELAMaW2XSNzNjAe1G77M/98i2RFgTi9PaoBdlan1v0gmjy/g5+NeARa3AXM+Qcan+EeR8Y7Di67CdSruO0Euiuf/K+BjJJAWybYBKL7A88vWYvhTpjn/otGZxD4AE8TFs7gNqnTuCn4PRP0oN3YxqRZHy+td8i71uEDqNNkv/8kCCFTmovJ9V5CjQkoP5Vxvm8u/Qq7Aj8lLxd8MJf52lzN5FObJbz+KkYBIS3RPIXm4+B/j1/24iWz68voMSfh6W0evsjTypsgk+PQSlV2aR1yqzZsknkvAa3a9+e0lW6bk3y5T/28HU3I1uTnvd5iS/1SZso8pmfIfU/JRZcp/TMmU/5iSjyr/D8tRiY79gXEoAAAAAElFTkSuQmCC', zyp: 'data:image/png;base64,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PtjS0pJfrSsWbrjhhu9+97v+1T/3uc/94Ac/6H2zH//4x7feemv++2VlZbW1tYZh/OpXvyo4fvbs2VCfuu222x599NEnn3xy2rRpfoj72GOPlZWVVVRUPPfccxdffHH+uVddddWaNWsMw6itrf3Nb37jUxvszKhRo/785z9DwsfH9ddf/8wzz4AyXnzxRbiRj/r6+vLyck3TVq9erShyVj3xxBO9n2716tVXX311/vv5+ahBYmhxAMZY0zTGWCQSsSxLURRd11MepkyZAtUVxhildNOmTZZlxWKxO+64A5KasLp2eTAMIxKJfPrTn/ZnAGNs1qxZELhalrV58+bGxsZVq1Z961vf2rNnD1yhu7v7M5/5THNz85YtW2AYoJ7GxsYbb7zxiiuu2LRpU77tJkRedu7cuRs2bGhqavJPIYSsW7du3rx506ZNmzJlyl/+8pft27fDp1CxAUtiWRbcIpvNVlVV3XDDDVlv97aiSAO7Z8+eVatWLVy4cPLkydu2bdu9e3c8HocDhoShKQDSvzBQzrnrulBmYozFYrGZM2fqus4Y0zRt+/btkUikq6sLaAiTF9ZkSP6Ew+Grr77acRw4IJPJTJo0affu3Qgh13VHjRp14MCBRYsWPfLII7fffvvevXuhdh8Oh0+ePAlFNJAOIURRlJMnT0ajUai/+wssvIhGo62trYqi+JkJOOXAgQPnnXdedXV1U1OTqqqu68ZisZUrV7quW11dfd999zU1NYHiOeeRSOSyyy6D7JNpmo7j7Nmz55VXXmlubp4zZ868efO++tWvHjt27Ec/+lESfotm0FX+oSnAR0HUaprm2rVrH3jggXzlV1RUVFZWKori88KXmmmahw4duvvuu/OPnzVr1ic/+Ul4BxSzc+fORYsW/fSnP124cGF7e7umaYcOHfrEJz4B6gTAxRsaGv76178ahgGlNHh+OOydd96ZM2fO73//+4JTLr/88ueff54QMm/evHXr1iGEjh8/vnTpUtu2Fy5cOG7cOKj2yG+T1rSWlpZly5b1pvbJkydXr14NyfAvfvGLDz300O23304IGbwCzrKdRlVVKGMBMMZjx46tq6u74IILxowZU19fH41GOzs7X3zxxUcffXT69OlQPY9Go5///OenT5/uOE40Gg2FQlARU1WVUlpTUwN+lK7rhmEIIQzD2LVr1/e+972HH354ypQphmG89tprqVRq6dKlsVgMCF5fX798+fKjR4/u3LkzEolEo9FYLDZ69Gj4W1lZuXbtWkVR7rzzzlgsBkOtr69fuXLlvn37Dh48+Le//S0UCkF9mDF27Ngxx3EikQiYslAoBHSurq4eO3bsGA/19fWQtb3qqqsmTZoE+VpKqW3b8JhDwpBnAOj26NGj8AI8s5aWlrKysnvvvRccR8MwXnrppdWrVz/11FPHjx+fP3++qqqQ2nzvvfe2bt2KMd6+fTv4svCEnPPjx4/v3bsXIfT222+Di53NZhVF2bFjx5IlSxYvXpxKpTjnixYtWrBgwd133w2VFkVRmpubV61ahRDq6OhIJpMPPPAAWEjDMF599dVf/OIXixcv/trXvgancM4VRWlqanriiScwxtls9hvf+MbXv/71u+66K5ORP6VBKY3H442NjZTSN954AyGUTCbb2tqWL18Oo1VV9cCBA/fcc091dfUtt9ySSCSACqlUasmSJUOyP0WHH6oYhlFWVpY/YwZ/7/7inbCHwV8HIRSJRIDUfSIcDucPcpAwDKOiomJYgrIhoCAn0WeKAuD3KAD8Mm/vULNg8cwfTX8X8Rf2gVULi79/x4L4vODTPgfZZ2A8wKjORQwmuB9xnN0gz+6sAAECBAgQIECAAAECBAgQIECAAAECBAgQIECAAAE+Cvh/lJwixOULzjgAAAAASUVORK5CYII=' };
  const PAGES = ['eb_dash', 'eb_bikes', 'eb_faults', 'eb_bills', 'eb_savings'];   // charging stations (eb_stations) have their own permission
  const chip = (map, k) => { const [t, c] = map[k] || [k || '—', 'x']; return `<span class="eb-chip ${c}">${esc(t)}</span>`; };
  const SETUP = '<div class="empty-state"><p>The E-Bike Project is not set up yet.</p><p class="hint">Ask the Super Admin to run <b>migration_85.sql</b> in Supabase (SQL Editor), then reopen this page.</p></div>';
  const missing = (e) => e && /relation|does not exist|schema cache|ebike|fh_eb_/i.test(e.message || '') && !/duplicate|unique/i.test(e.message || '');
  const err = (e) => {
    const m = (e && e.message) || String(e || '');
    if (/ebikes_reg_uq/.test(m)) return 'This registration number is already in the list.';
    if (/ebikes_engine_uq/.test(m)) return 'This engine number is already in the list.';
    if (/ebikes_chassis_uq/.test(m)) return 'This chassis number is already in the list.';
    if (/ebike_issues_one_open/.test(m)) return 'This bike is already issued. Take it back first.';
    if (/ebike_faults_one_open/.test(m)) return 'This bike already has an open fault. Update that one.';
    if (/ebike_bills_uq/.test(m)) return 'A bill for this bike and month is already saved.';
    if (missing(e)) return 'Please run migration_85.sql in Supabase first.';
    if (/row-level security|permission/i.test(m)) return 'You do not have permission for this.';
    return m || 'Something went wrong';
  };
  const regAll = () => (typeof fhRegAll === 'function' ? fhRegAll() : state.regions) || [];
  const regName = (id) => (regAll().find((r) => r.id === id) || {}).name || '';
  // v187: e-bike regions (the project's own regions, e.g. "Lahore" = Lahore Center + North + South + DHA). Needs migration_86.
  const EBR = { list: [], ok: false };
  const ebrById = (id) => EBR.list.find((r) => r.id === id) || null;
  const usesOk = (r, use) => !use || r.use_for === 'all' || r.use_for === use;
  const ebrFor = (use) => EBR.list.filter((r) => r.active !== false && usesOk(r, use)).sort((a, b) => (a.sort || 100) - (b.sort || 100) || a.name.localeCompare(b.name));
  // the e-bike region that holds a Home Sampling region (exact "used for" first)
  const hsToEb = (hsId, use) => { if (!hsId) return null; const c = EBR.list.filter((r) => r.active !== false && (r.hs_region_ids || []).includes(hsId)); return c.find((r) => r.use_for === use) || c.find((r) => usesOk(r, use)) || c[0] || null; };
  const ebOf = (b) => (b && b.eb_region_id) || ((hsToEb(b && b.region_id, b && b.use_for) || {}).id) || null;
  const ebName = (id) => (ebrById(id) || {}).name || '';
  const placeName = (b) => ebName(ebOf(b)) || regName(b.region_id) || '';
  // cities of an e-bike region: its own list + the sub-regions of its Home Sampling regions
  const ebCities = (id) => { const r = ebrById(id); if (!r) return []; const subs = (E.subs || []).filter((x) => (r.hs_region_ids || []).includes(x.region_id)).map((x) => x.name); return [...new Set([...(r.cities || []), ...subs].filter(Boolean))].sort((a, b) => a.localeCompare(b)); };
  async function loadEbr() {
    try { const r = await sb.from('ebike_regions').select('*').order('sort').order('name'); EBR.ok = !r.error; EBR.list = r.error ? [] : (r.data || []); } catch (_e) { EBR.ok = false; EBR.list = []; }
    if (!E.subs) { try { const r = await sb.from('sub_regions').select('id, name, region_id'); E.subs = r.data || []; } catch (_e) { E.subs = []; } }
  }
  const E = { d: null, t: 0, acc: null, mine: [], roster: null, people: null, f: { q: '', st: '', co: '', use: '', reg: '', city: '' }, shown: 200, ftab: 'open', btab: 'entry', bym: ymAdd(thisYm(), -1), rep: { from: ymAdd(thisYm(), -6), to: ymAdd(thisYm(), -1), by: 'month' }, sav: { from: ymAdd(thisYm(), -6), to: ymAdd(thisYm(), -1), by: 'month' } };

  // ---------------------------------------------------------------- who may do what (same rules as the database)
  function inScope(a, b) {
    return (!(a.region_ids || []).length || a.region_ids.includes(b.region_id) || a.region_ids.includes(ebOf(b)))
      && (!(a.cities || []).length || a.cities.map(lc).includes(lc(b.city)))
      && (!(a.uses || []).length || a.uses.includes(b.use_for));
  }
  function canWrite(b) {
    if (full()) return true;
    if (E.acc && E.acc.can_manage && inScope(E.acc, b)) return true;
    return role() === 'courier_supervisor' && b.use_for === 'courier';
  }
  // read rule (the database applies the same; this keeps the screens tidy too)
  function canRead(b) {
    if (full() || role() === 'admin' || canWrite(b)) return true;
    if (E.acc && inScope(E.acc, b)) return true;
    if (['team_lead', 'regional_poc', 'coordinator'].includes(role())) { const mine = state.myRegionIds || []; if (mine.includes(b.region_id)) return true; const er = ebrById(b.eb_region_id); return !!(er && (er.hs_region_ids || []).some((x) => mine.includes(x))); }
    return false;
  }
  // charging stations: Super Admin + Inventory Coordinator manage; Admin reads; others by permission (Settings → Access Control)
  const stView = () => !!(state && state.profile);   // v234: everyone signed in (riders too) can see the charging stations (migration_115); changing still needs stEdit
  const stEdit = () => full() || hasPermission('eb_stations_edit');
  const canAdd = () => full() || role() === 'courier_supervisor' || !!(E.acc && E.acc.can_manage);
  const anyWrite = () => canAdd();
  const useChoices = () => (full() || (E.acc && E.acc.can_manage && !(E.acc.uses || []).length) ? Object.keys(USE) : role() === 'courier_supervisor' && !(E.acc && E.acc.can_manage) ? ['courier'] : [...new Set([...(E.acc && E.acc.can_manage ? E.acc.uses : []), ...(role() === 'courier_supervisor' ? ['courier'] : [])])]);
  window.ebNavViews = function () {
    if (!state.profile) return [];
    const r = role(); const v = [];
    if (full() || ['admin', 'courier_supervisor', 'team_lead', 'regional_poc', 'coordinator'].includes(r)) v.push(...PAGES);
    else if (E.acc) v.push(...((E.acc.pages || []).length ? PAGES.filter((p) => E.acc.pages.includes(p)) : PAGES));
    if (stView()) v.push('eb_stations');
    if (full()) v.push('eb_access');
    if (E.mine.length) v.push('eb_my');
    return v;
  };
  window.fhEbInit = async function () {
    E.acc = null; E.mine = []; E.d = null; E.roster = null; E.people = null;
    if (!state.user) return;
    try { const { data, error } = await sb.from('ebike_access').select('*').eq('user_id', state.user.id).maybeSingle(); if (!error) E.acc = data || null; } catch (_e) { /* not set up */ }
    try {
      const id = state.user.id;
      const { data, error } = await sb.from('ebike_issues').select('id, bike_id, kind, holder1_id, holder1_name, holder2_id, holder2_name, issued_date').is('returned_date', null).or(`holder1_id.eq.${id},holder2_id.eq.${id}`);
      if (!error) E.mine = data || [];
    } catch (_e) { /* not set up */ }
  };

  // ---------------------------------------------------------------- styles
  function css() {
    if (document.getElementById('eb-css')) return;
    const s = document.createElement('style'); s.id = 'eb-css';
    s.textContent = `
    .eb-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}
    .eb-logos{display:flex;gap:8px;margin-left:auto}
    .eb-logo{display:inline-flex;align-items:center;justify-content:center;border-radius:9px;overflow:hidden;flex:none;vertical-align:middle;border:1px solid #e3e7f2}
    .eb-logo img{display:block;width:100%;height:100%;object-fit:contain}
    .eb-logo.jbr{background:#fff;padding:0 6px} .eb-logo.zyp{background:#000;border-color:#000} .eb-logo.zypw{background:#000;border-color:#000;padding:0} .st-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px} .st-card{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:7px;font-size:13px}
    .st-card .st-h{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:15px;color:#1E2A6E} .st-card .st-l{color:#33406e;line-height:1.45}
    .st-cb{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px} .st-cb .btn{text-decoration:none} .st-call{color:#1E2A6E!important} .st-wa{color:#128c4a!important;border-color:#9fd8b6!important}
    .st-rsum{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:10px 12px;font-size:13px;color:#33406e;margin-bottom:10px} html.fh-dark .st-rsum{background:#171e46;border-color:#273066;color:#c9d2ff} .st-dist{display:inline-block;margin-top:2px;font-size:12px;font-weight:700;color:#1E2A6E;background:#eef1ff;border-radius:999px;padding:1px 8px} html.fh-dark .st-dist{background:#2a3580;color:#fff} .st-more{margin:6px 0 10px;border:1px dashed #d6dbec;border-radius:10px;padding:6px 10px} .st-more summary{cursor:pointer;font-weight:600;color:#33406e}
    html.fh-dark .st-card{background:#171e46;border-color:#273066} html.fh-dark .st-card .st-l{color:#c9d2ff} html.fh-dark .st-card .st-h{color:#e8ecff} .eb-t .eb-ck{width:30px;padding-right:0} .eb-t .eb-ck input{width:16px;height:16px;margin:0;cursor:pointer} .eb-logo.tx{background:#eef1fb;color:#1E2A6E;font-weight:800;font-size:11px}
    .eb-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:14px}
    .eb-k{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:11px 14px;box-shadow:0 8px 18px -14px rgba(20,28,80,.35);position:relative}
    .eb-k[data-go]{cursor:pointer} .eb-k[data-go]:hover{border-color:#b9c3ee} .eb-k.on{outline:2px solid #4a5bc2}
    .eb-k small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:#6a7397}
    .eb-k b{font-family:'Space Grotesk',Inter,sans-serif;font-size:clamp(19px,1.75vw,25px);color:#151C3F;line-height:1.25;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .eb-k em{font-style:normal;font-size:11.5px;color:#7a819c}
    .eb-k.hero{background:linear-gradient(160deg,#26357F,#1E2A6E);border-color:transparent} .eb-k.hero small{color:#c8d0ff} .eb-k.hero b{color:#fff} .eb-k.hero em{color:#c8d0ff}
    .eb-k.good b{color:#1f7a45} .eb-k.warn b{color:#b9770e} .eb-k.bad b{color:#c0392b}
    .eb-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
    .eb-bar input[type=search]{flex:1 1 220px;min-width:180px;height:38px;border:1px solid #dfe3ee;border-radius:10px;padding:0 12px;font:inherit;font-size:13px;background:#fff}
    .eb-bar input[type=month],.eb-bar input[type=date]{height:38px;border:1px solid #dfe3ee;border-radius:10px;padding:0 10px;font:inherit;font-size:13px;background:#fff}
    .eb-acts{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
    .eb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:14px;margin-bottom:14px}
    .eb-card{background:#fff;border:1px solid #e3e7f2;border-radius:14px;padding:13px 15px;box-shadow:0 8px 20px -16px rgba(20,28,80,.35);min-width:0}
    .eb-card h3{margin:0 0 10px;font-size:14px;color:#1E2A6E;display:flex;align-items:center;gap:8px}
    .eb-co{display:flex;gap:12px;align-items:center} .eb-co .nums{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;flex:1;text-align:center}
    .eb-co .nums b{display:block;font-size:19px;color:#151C3F;font-family:'Space Grotesk',Inter,sans-serif} .eb-co .nums small{font-size:10.5px;color:#6a7397;text-transform:uppercase;letter-spacing:.4px}
    .eb-hb{display:flex;flex-direction:column;gap:7px}
    .eb-hb div{display:grid;grid-template-columns:120px 1fr 74px;gap:8px;align-items:center;font-size:12.5px}
    .eb-hb i{height:10px;border-radius:9px;background:#eceff7;overflow:hidden;display:block} .eb-hb i em{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#4a5bc2,#1E2A6E)}
    .eb-hb i em.a{background:linear-gradient(90deg,#f0b43a,#c98a10)} .eb-hb i em.g{background:linear-gradient(90deg,#3cc47c,#1f7a45)} .eb-hb i em.r{background:linear-gradient(90deg,#ef7a63,#c0392b)} .eb-hb i em.x{background:#aab2d6}
    .eb-hb span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#3a426a} .eb-hb strong{text-align:right;font-variant-numeric:tabular-nums;color:#151C3F}
    .eb-cols{display:flex;align-items:flex-end;gap:6px;height:150px;padding-top:8px}
    .eb-cols div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;height:100%;min-width:0}
    .eb-cols i{display:block;width:100%;max-width:38px;border-radius:7px 7px 3px 3px;background:linear-gradient(180deg,#4a5bc2,#1E2A6E);min-height:2px}
    .eb-cols small{font-size:10.5px;color:#6a7397;white-space:nowrap} .eb-cols b{font-size:10.5px;color:#151C3F;font-weight:700;white-space:nowrap}
    .eb-tw{overflow:auto;max-height:calc(100vh - 300px);border:1px solid #e8ebf4;border-radius:12px;background:#fff}
    .eb-tw.free{max-height:none}
    .eb-t{width:100%;border-collapse:separate;border-spacing:0;font-size:13px}
    .eb-t th{position:sticky;top:0;z-index:1;background:#eef1fb;color:#1c2b6e;font-size:11px;text-transform:uppercase;letter-spacing:.04em;padding:8px 10px;text-align:left;white-space:nowrap}
    .eb-t td{padding:7px 10px;border-bottom:1px solid #eef0f6;white-space:nowrap;vertical-align:middle} .eb-t tbody tr:hover td{background:#f8f9fd}
    .eb-t td.w{white-space:normal;min-width:150px} .eb-t td.acts{white-space:normal;min-width:190px;max-width:260px} .eb-t td.n,.eb-t th.n{text-align:right;font-variant-numeric:tabular-nums}
    .eb-t tfoot td{position:sticky;bottom:0;background:#eef1fb;font-weight:700;border-top:1px solid #dfe3ee}
    .eb-t .btn.small{padding:3px 9px!important;font-size:12px!important;height:27px;min-height:0!important;margin:1px}
    .eb-t input{height:30px;border:1px solid #dfe3ee;border-radius:7px;padding:0 7px;font:inherit;font-size:13px;width:100px;background:#fff} .eb-t input.w{width:120px} .eb-t input.chg{border-color:#4a5bc2;background:#f3f5ff}
    .eb-chip{display:inline-block;padding:2px 9px;border-radius:99px;font-size:11.5px;font-weight:600;white-space:nowrap}
    .eb-chip.g{background:#e0f3e6;color:#1f6b3a} .eb-chip.a{background:#fdf0d5;color:#9a6a0a} .eb-chip.r{background:#fde7e1;color:#b0391b} .eb-chip.n{background:#e8eefc;color:#2c4aa8} .eb-chip.x{background:#eef0f6;color:#6a7397}
    .eb-sub{font-size:11.5px;color:#7a819c} .eb-rt tr.eb-tot td{background:#eef1fb;font-weight:700} .eb-rt tr.eb-rc td{background:#fafbff;font-size:12.5px} .eb-tg{display:inline-block;width:12px;color:#4a5bc2}
    html.fh-dark .eb-rt tr.eb-tot td{background:#1d2558} html.fh-dark .eb-rt tr.eb-rc td{background:#141a42} .eb-mono{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12px}
    .eb-tabs{display:inline-flex;flex-wrap:wrap;background:#f0f2f8;border-radius:12px;padding:3px;gap:2px;margin-bottom:12px}
    .eb-tabs button{all:unset;cursor:pointer;padding:8px 15px;border-radius:9px;font-size:13px;font-weight:600;color:#4a537a}
    .eb-tabs button.on{background:#1E2A6E;color:#fff;box-shadow:0 4px 10px -4px rgba(30,42,110,.6)} .eb-tabs b{display:inline-block;min-width:18px;padding:0 5px;margin-left:5px;border-radius:9px;background:rgba(0,0,0,.08);font-size:11px;text-align:center}
    .eb-tabs button.on b{background:rgba(255,255,255,.22)}
    .eb-seg{display:flex;gap:8px;flex-wrap:wrap} .eb-seg label{display:flex;gap:7px;align-items:center;border:1px solid #dfe3ee;border-radius:10px;padding:8px 12px;cursor:pointer;font-size:13px;font-weight:600;color:#1E2A6E}
    .eb-seg label:has(input:checked){background:#1E2A6E;color:#fff;border-color:#1E2A6E} .eb-seg input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none} .eb-seg label{position:relative} .eb-seg label:has(input:focus-visible){box-shadow:0 0 0 3px rgba(74,91,194,.3)}
    .eb-two{display:grid;grid-template-columns:1fr 1fr;gap:10px} .eb-three{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px} .eb-three.eb-lg3{grid-template-columns:1fr 1fr 1.4fr}
    @media (max-width:560px){.eb-two,.eb-three,.eb-three.eb-lg3{grid-template-columns:1fr}.eb-hb div{grid-template-columns:90px 1fr 60px}}
    .eb-box{border:1px solid #e3e7f2;border-radius:12px;padding:10px 12px;margin-bottom:10px;background:#fafbff}
    .eb-box h4{margin:0 0 8px;font-size:13px;color:#1E2A6E}
    .eb-log{display:flex;flex-direction:column;gap:0;max-height:60vh;overflow:auto}
    .eb-log div{display:grid;grid-template-columns:130px 1fr;gap:10px;padding:7px 2px;border-bottom:1px solid #eef0f6;font-size:12.5px} .eb-log small{color:#7a819c}
    .eb-my{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}
    .eb-my .eb-card dl{display:grid;grid-template-columns:auto 1fr;gap:5px 14px;margin:8px 0 12px;font-size:13px} .eb-my dt{color:#6a7397} .eb-my dd{margin:0;font-weight:600;color:#151C3F}
    .eb-good{color:#1f7a45;font-weight:700} .eb-bad{color:#c0392b;font-weight:700} .eb-warn{color:#b9770e;font-weight:700}
    .eb-note{font-size:12.5px;color:#4a537a;background:#f6f7fc;border-radius:10px;padding:9px 12px;margin-bottom:12px;line-height:1.55}
    html.fh-dark .eb-k,html.fh-dark .eb-card,html.fh-dark .eb-tw{background:#171e46;border-color:#273066} html.fh-dark .eb-k b,html.fh-dark .eb-co .nums b,html.fh-dark .eb-hb strong,html.fh-dark .eb-cols b,html.fh-dark .eb-my dd{color:#eef1ff}
    html.fh-dark .eb-k.hero{background:linear-gradient(160deg,#2c3a8f,#1b2560)} html.fh-dark .eb-card h3,html.fh-dark .eb-box h4{color:#c9d2ff} html.fh-dark .eb-hb span{color:#c3cae8} html.fh-dark .eb-hb i{background:#0f1538}
    html.fh-dark .eb-bar input,html.fh-dark .eb-t input{background:#0f1538;border-color:#273066;color:#e8ecff} html.fh-dark .eb-t input.chg{background:#1d2a66}
    html.fh-dark .eb-t th{background:#1d2558;color:#dfe5ff} html.fh-dark .eb-t td{border-color:#273066;color:#dfe5ff} html.fh-dark .eb-t tbody tr:hover td{background:#1d2558} html.fh-dark .eb-t tfoot td{background:#1d2558}
    html.fh-dark .eb-tabs{background:#0f1538} html.fh-dark .eb-tabs button{color:#c3cae8} html.fh-dark .eb-tabs button.on{background:#E0B23B;color:#151C3F}
    html.fh-dark .eb-seg label{border-color:#273066;color:#c9d2ff} html.fh-dark .eb-seg label:has(input:checked){background:#E0B23B;color:#151C3F;border-color:#E0B23B}
    html.fh-dark .eb-box,html.fh-dark .eb-note{background:#0f1538;border-color:#273066;color:#c3cae8} html.fh-dark .eb-log div{border-color:#273066}
    html.fh-dark .eb-logo{border-color:#273066} html.fh-dark .eb-logo.tx{background:#1d2558;color:#c9d2ff}
    html.fh-dark .eb-chip.g{background:#173d2b;color:#7ee2a8} html.fh-dark .eb-chip.a{background:#3d3115;color:#ffd27a} html.fh-dark .eb-chip.r{background:#45201a;color:#ffb0a6} html.fh-dark .eb-chip.n{background:#1d2a66;color:#b9c8ff} html.fh-dark .eb-chip.x{background:#262d55;color:#aab2d6}
    `;
    document.head.appendChild(s);
    // big numbers that do not fit their tile get a smaller font (never cut off)
    const fit = () => document.querySelectorAll('#main-content .eb-k b').forEach((b) => { if (b.dataset.fit) return; b.dataset.fit = '1'; let f = parseFloat(getComputedStyle(b).fontSize) || 24; while (b.scrollWidth > b.clientWidth + 1 && f > 13) { f -= 1; b.style.fontSize = f + 'px'; } });
    let t = 0; const m = document.getElementById('main-content');
    if (m) new MutationObserver(() => { if (!t) t = requestAnimationFrame(() => { t = 0; if (m.querySelector('.eb-k')) fit(); }); }).observe(m, { childList: true, subtree: true });
    window.addEventListener('resize', () => { document.querySelectorAll('#main-content .eb-k b').forEach((b) => { b.style.fontSize = ''; delete b.dataset.fit; }); fit(); });
  }

  // ---------------------------------------------------------------- data
  async function load(force) {
    if (E.d && !force && Date.now() - E.t < 60000) return E.d;
    const all = (t) => fvFetchAll(() => sb.from(t).select('*').order('created_at').order('id'));
    await loadEbr();
    const [co, bikesAll, issues, faults, bills, exps, set] = await Promise.all([
      sb.from('ebike_companies').select('*').order('code'), all('ebikes'), all('ebike_issues'), all('ebike_faults'), all('ebike_bills'), all('ebike_expenses'), sb.from('ebike_settings').select('*')
    ]);
    if (co.error) throw co.error;
    let bikes = bikesAll;
    const vis = bikes.filter(canRead); const vid = new Set(vis.map((b) => b.id));
    const mineB = (x) => vid.has(x.bike_id);
    const d = { companies: co.data || [], bikes: vis, issues: issues.filter(mineB), faults: faults.filter(mineB), bills: bills.filter(mineB), exps: exps.filter((x) => (x.bike_id ? vid.has(x.bike_id) : full() || role() === 'admin')), set: {} };
    bikes = vis;
    (set.data || []).forEach((r) => { d.set[r.key] = r.value; });
    d.coById = new Map(d.companies.map((c) => [c.id, c]));
    d.bikeById = new Map(bikes.map((b) => [b.id, b]));
    d.openIssue = new Map(); issues.forEach((i) => { if (!i.returned_date) d.openIssue.set(i.bike_id, i); });
    d.openFault = new Map(); faults.forEach((f) => { if (['reported', 'at_ho', 'at_factory'].includes(f.status)) d.openFault.set(f.bike_id, f); });
    E.d = d; E.t = Date.now();
    return d;
  }
  async function loadRoster() {
    if (E.roster) return E.roster;
    let rows = [];
    try { rows = await fvFetchAll(() => sb.from('roster_entries').select('id, rider_id, region_id, sub_region_id, status, official_mobile, profiles!rider_id(full_name, employee_id, phone)').neq('status', 'removed').order('id')); } catch (_e) { rows = []; }
    let subs = [];
    try { const r = await sb.from('sub_regions').select('id, name, region_id'); subs = r.data || []; } catch (_e) { /* */ }
    const subName = new Map(subs.map((s) => [s.id, s.name]));
    E.subs = subs;
    if (!full() && role() !== 'admin') {
      const regs = E.acc && (E.acc.region_ids || []).length ? E.acc.region_ids : ['team_lead', 'regional_poc', 'coordinator'].includes(role()) ? (state.myRegionIds || []) : null;
      if (regs) rows = rows.filter((e) => regs.includes(e.region_id));
    }
    E.roster = rows.filter((e) => e.rider_id).map((e) => ({ entry: e.id, id: e.rider_id, name: (e.profiles || {}).full_name || '—', emp: (e.profiles || {}).employee_id || '', phone: e.official_mobile || (e.profiles || {}).phone || '', region_id: e.region_id, city: subName.get(e.sub_region_id) || regName(e.region_id) }));
    return E.roster;
  }
  async function loadPeople() {
    if (E.people) return E.people;
    let list = [];
    try { const r = await sb.rpc('fh_team_directory'); if (!r.error && Array.isArray(r.data)) list = r.data; } catch (_e) { /* */ }
    if (!list.length) { try { const r = await sb.from('profiles').select('id, full_name, employee_id, phone, role, status').eq('status', 'active'); list = r.data || []; } catch (_e) { /* */ } }
    E.people = list.filter((p) => p.full_name).map((p) => ({ id: p.id, name: p.full_name, emp: p.employee_id || '', phone: p.phone || '', role: p.role })).sort((a, b) => a.name.localeCompare(b.name));
    return E.people;
  }
  // v230: wide ZYP badge (red Z + ZYP) used only in the E-bikes & Issuance table, same size as the ESwap badge
  const ZYP_WIDE = 'data:image/png;base64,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';
  function tLogo(c) { c = c || {}; if (lc(c.code) === 'zyp') return `<span class="eb-logo zypw" style="height:24px;width:70px" title="${esc(c.name || c.code)}"><img src="${ZYP_WIDE}" alt="${esc(c.name || c.code)}"></span>`; return logo(c, 24); }
  const coOf = (b) => (E.d && E.d.coById.get(b.company_id)) || {};
  function logo(c, h) {
    h = h || 26; c = c || {};
    const k = lc(c.code);
    if (k === 'zyp') return `<span class="eb-logo zypw" style="height:${h}px;width:${Math.round(h * 2.9)}px" title="${esc(c.name || c.code)}"><img src="${ZYP_WIDE}" alt="${esc(c.name || c.code)}" loading="lazy"></span>`;   // v234: wide ZYP badge everywhere (same size as ESwap)
    if (LOGO[k]) return `<span class="eb-logo ${k}" style="height:${h}px;width:${k === 'jbr' ? Math.round(h * 2.9) : h}px" title="${esc(c.name || c.code)}"><img src="${LOGO[k]}" alt="${esc(c.name || c.code)}" loading="lazy"></span>`;
    return `<span class="eb-logo tx" style="height:${h}px;min-width:${h}px;padding:0 6px" title="${esc(c.name || '')}">${esc((c.code || c.name || '?').slice(0, 4).toUpperCase())}</span>`;
  }
  const holders = (i) => (!i ? '' : i.kind === 'pool' ? 'Office — ' + (i.managed_by || 'kept in hand') : [i.holder1_name, i.holder2_name].filter(Boolean).join(' & '));
  const holderCount = (i) => (!i || i.kind === 'pool' ? 0 : (i.holder1_name || i.holder1_id ? 1 : 0) + (i.holder2_name || i.holder2_id ? 1 : 0));
  const cities = (d) => [...new Set([...d.bikes.map((b) => b.city), ...(E.roster || []).map((r) => r.city), ...(E.subs || []).map((s) => s.name)].filter(Boolean).map((x) => String(x).trim()))].sort((a, b) => a.localeCompare(b));
  function bikeMatch(b, f) {
    f = f || E.f;
    if (f.co && b.company_id !== f.co) return false;
    if (f.use && b.use_for !== f.use) return false;
    if (f.reg && b.region_id !== f.reg && ebOf(b) !== f.reg) return false;
    if (f.city && lc(b.city) !== lc(f.city)) return false;
    if (f.st && b.status !== f.st) return false;
    if (f.q) {
      const i = E.d.openIssue.get(b.id); const t = lc(f.q);
      if (![b.reg_no, b.engine_no, b.chassis_no, b.battery_no, b.model, coOf(b).name, i && i.holder1_name, i && i.holder2_name, i && i.holder1_emp, i && i.holder2_emp, b.city, regName(b.region_id), placeName(b)].some((x) => lc(x).includes(t))) return false;
    }
    return true;
  }
  function filterBar(d, opt) {
    opt = opt || {};
    const regs = EBR.list.length ? ebrFor(E.f.use || null).map((r) => [r.id, r.name + (r.use_for !== 'all' && !E.f.use ? ' · ' + (USE[r.use_for] || [''])[0] : '')])
      : [...new Set(d.bikes.map((b) => b.region_id).filter(Boolean).concat((E.roster || []).map((r) => r.region_id)))].map((id) => [id, regName(id)]).filter((x) => x[1]).sort((a, b) => a[1].localeCompare(b[1]));
    const cs = cities(d);
    return `<div class="eb-bar">
      ${opt.search ? `<input type="search" id="eb-q" placeholder="Search reg no, engine, chassis, holder, employee ID…" value="${esc(E.f.q)}">` : ''}
      <select id="eb-fco"><option value="">All companies</option>${d.companies.map((c) => `<option value="${c.id}" ${E.f.co === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <select id="eb-fuse"><option value="">Riders & couriers</option>${Object.keys(USE).map((k) => `<option value="${k}" ${E.f.use === k ? 'selected' : ''}>${USE[k][0]}</option>`).join('')}</select>
      <select id="eb-freg"><option value="">All regions</option>${regs.map(([id, n]) => `<option value="${id}" ${E.f.reg === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <select id="eb-fcity"><option value="">All cities</option>${cs.map((c) => `<option ${lc(E.f.city) === lc(c) ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      ${opt.status ? `<select id="eb-fst"><option value="">Any status</option>${Object.keys(ST).map((k) => `<option value="${k}" ${E.f.st === k ? 'selected' : ''}>${ST[k][0]}</option>`).join('')}</select>` : ''}
      ${E.f.co || E.f.use || E.f.reg || E.f.city || E.f.st || E.f.q ? '<button class="btn outline small" type="button" id="eb-fclr">✕ Clear</button>' : ''}
      ${opt.extra || ''}
    </div>`;
  }
  function wireBar(redraw) {
    const on = (id, k) => { const el = document.getElementById(id); if (el) el.onchange = () => { E.f[k] = el.value; E.shown = 200; redraw(); }; };
    on('eb-fco', 'co'); on('eb-fuse', 'use'); on('eb-freg', 'reg'); on('eb-fcity', 'city'); on('eb-fst', 'st');
    const c = document.getElementById('eb-fclr'); if (c) c.onclick = () => { E.f = { q: '', st: '', co: '', use: '', reg: '', city: '' }; redraw(); };
    const q = document.getElementById('eb-q');
    if (q) q.oninput = () => { E.f.q = q.value; clearTimeout(E.qt); E.qt = setTimeout(() => { redraw(); const n = document.getElementById('eb-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
  }
  const hb = (rows, max, cls) => `<div class="eb-hb">${rows.map(([l, v, t, c]) => `<div><span title="${esc(l)}">${esc(l)}</span><i><em class="${c || cls || ''}" style="width:${max ? Math.max(2, Math.round((v / max) * 100)) : 0}%"></em></i><strong>${t != null ? t : n0(v)}</strong></div>`).join('') || '<p class="hint">No data yet.</p>'}</div>`;

  // ---------------------------------------------------------------- router
  window.renderEbike = async function (view) {
    css();
    const main = document.getElementById('main-content');
    document.getElementById('topbar-actions').innerHTML = '';
    if (!(window.ebNavViews() || []).includes(view)) { main.innerHTML = emptyState('You do not have access to this page.'); return; }
    main.innerHTML = '<div class="mono">Loading…</div>';
    if (E.lastView !== view) { E.f.q = ''; E.shown = 200; E.lastView = view; }   // the search box is per page; the other filters stay
    try {
      if (view === 'eb_my') { await pageMy(); return; }
      await load(true);
      if (view === 'eb_dash') { await loadRoster(); await pageDash(); }
      else if (view === 'eb_bikes') { await pageBikes(); loadRoster().then(() => {}); }
      else if (view === 'eb_faults') pageFaults();
      else if (view === 'eb_bills') pageBills();
      else if (view === 'eb_savings') await pageSavings();
      else if (view === 'eb_access') { await loadRoster(); await pageAccess(); }
      else if (view === 'eb_stations') await pageStations();
    } catch (e) {
      console.error(e);
      main.innerHTML = missing(e) ? SETUP : `<div class="empty-state">${esc(err(e))}</div>`;
    }
  };
  const refresh = () => renderEbike(state.view);

  // ---------------------------------------------------------------- EXECUTIVE DASHBOARD
  let fuelCache = null;
  async function fuelRates() {
    if (fuelCache) return fuelCache;
    const out = { home_sampling: {}, courier: {}, all: {} };
    try {
      const { data, error } = await sb.rpc('fh_eb_fuel_rate', { p_from: null, p_to: null });
      if (!error) (data || []).forEach((r) => {
        const k = /courier/i.test(r.category) ? 'courier' : /home|sampl|rider|phleb/i.test(r.category) ? 'home_sampling' : null;
        const add = (o) => { const x = o[r.month] || (o[r.month] = { amount: 0, km: 0 }); x.amount += +r.amount || 0; x.km += +r.km || 0; };
        if (k) add(out[k]); add(out.all);
      });
    } catch (_e) { /* no fuel data */ }
    fuelCache = out; return out;
  }
  // Rs per KM for a bike's use in a month (Fuel Trends of that month, or the nearest earlier month; or the typed rate)
  function rateFor(rates, use, ym) {
    const cfg = (E.d.set.fuel_rate || {});
    if (cfg.mode === 'manual') {
      const mo = cfg.months || {}; const u = use || 'home_sampling';
      const ms = Object.keys(mo).filter((m) => mo[m] && mo[m][u] != null && mo[m][u] !== '').sort();
      const m = ms.filter((x) => x <= ym).pop();
      if (m) return { rate: +mo[m][u], src: m === ym ? 'Typed rate · ' + ymLabel(m) : 'Typed rate of ' + ymLabel(m) };
      const v = +cfg[u] || +cfg.home_sampling || 0; return { rate: v, src: 'Typed default rate' };
    }
    const pickFrom = (o) => {
      const ms = Object.keys(o).filter((m) => o[m].km > 0).sort();
      if (!ms.length) return null;
      const m = ms.filter((x) => x <= ym).pop() || ms[0];
      return { rate: o[m].amount / o[m].km, src: 'Fuel Trends ' + ymLabel(m) };
    };
    return pickFrom(rates[use === 'courier' ? 'courier' : 'home_sampling']) || pickFrom(rates.all) || { rate: 0, src: 'No fuel data' };
  }
  // v187: issuance by e-bike region — Home Sampling (riders) and Courier tables; a region row opens its Home Sampling regions
  function regionTables(bikes, roster, withBike, showRiders, f) {
    const d = E.d;
    const keyOfHs = (hsId) => { const er = hsToEb(hsId, 'home_sampling'); return er ? er.id : 'hs:' + (hsId || '-'); };
    const nameOf = (k) => (String(k).indexOf('hs:') === 0 ? (regName(k.slice(3)) || '(no region)') + ' *' : ebName(k) || '(no region)');
    const bikeKey = (b) => ebOf(b) || 'hs:' + (b.region_id || '-');
    const out = [];
    const tableWrap = (title, sub, head, body, note) => `<div class="eb-card" style="margin-bottom:14px"><h3>${title}</h3>${sub ? `<p class="eb-sub" style="margin:-4px 0 8px">${sub}</p>` : ''}<div class="eb-tw free"><table class="eb-t eb-rt"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>${note ? `<p class="eb-sub" style="margin:8px 0 0">${note}</p>` : ''}</div>`;
    if (f.use !== 'courier' && f.use !== 'other') {
      const hsB = bikes.filter((b) => b.use_for === 'home_sampling');
      const keys = new Set([...(showRiders ? roster.map((r) => keyOfHs(r.region_id)) : []), ...hsB.map(bikeKey), ...EBR.list.filter((r) => r.active !== false && usesOk(r, 'home_sampling') && (!f.reg || r.id === f.reg)).map((r) => r.id)]);
      const rows = [...keys].map((k) => {
        const rr = roster.filter((r) => keyOfHs(r.region_id) === k); const rb = hsB.filter((b) => bikeKey(b) === k);
        const ri = rb.map((b) => d.openIssue.get(b.id)).filter(Boolean);
        const cov = rr.filter((r) => withBike.has(r.id)).length, other = ri.filter((i) => i.kind === 'outside').reduce((a, i) => a + holderCount(i), 0);
        const subs = [...new Set([...rr.map((r) => r.region_id), ...rb.map((b) => b.region_id)].filter(Boolean))].map((h) => { const sr = rr.filter((r) => r.region_id === h); const sc = sr.filter((r) => withBike.has(r.id)).length; return { n: regName(h) || '—', riders: sr.length, cov: sc, iss: rb.filter((b) => b.region_id === h && b.status === 'issued').length }; }).sort((a, b) => b.riders - a.riders);
        return { k, n: nameOf(k), riders: rr.length, cov, other, people: cov + other, iss: rb.filter((b) => b.status === 'issued').length, stock: rb.filter((b) => b.status === 'in_stock').length, rep: rb.filter((b) => b.status === 'in_repair').length, subs };
      }).filter((r) => r.riders || r.iss || r.stock || r.rep || ebrById(r.k)).sort((a, b) => b.riders - a.riders || b.iss - a.iss || a.n.localeCompare(b.n));
      const T = rows.reduce((a, r) => ({ riders: a.riders + r.riders, cov: a.cov + r.cov, other: a.other + r.other, people: a.people + r.people, iss: a.iss + r.iss, stock: a.stock + r.stock, rep: a.rep + r.rep }), { riders: 0, cov: 0, other: 0, people: 0, iss: 0, stock: 0, rep: 0 });
      const head = '<th>Region</th><th class="n">Riders on roster</th><th class="n">Riders with e-bike</th><th class="n">% issued</th><th class="n">Riders pending</th><th class="n">Other staff with e-bike</th><th class="n">People with e-bike</th><th class="n">Bikes issued</th><th class="n">In hand</th><th class="n">In repair</th>';
      const line = (r, sub) => `<td class="n">${n0(r.riders)}</td><td class="n">${n0(r.cov)}</td><td class="n"><b class="${pct(r.cov, r.riders) >= 90 ? 'eb-good' : pct(r.cov, r.riders) >= 60 ? 'eb-warn' : r.riders ? 'eb-bad' : ''}">${r.riders ? pct(r.cov, r.riders) + '%' : '—'}</b></td><td class="n">${n0(r.riders - r.cov)}</td>${sub ? '<td></td><td></td>' : `<td class="n">${n0(r.other)}</td><td class="n">${n0(r.people)}</td>`}<td class="n">${n0(r.iss)}</td>${sub ? '<td></td><td></td>' : `<td class="n">${n0(r.stock)}</td><td class="n">${n0(r.rep)}</td>`}`;
      const body = rows.map((r) => `<tr class="eb-rp" data-k="${esc(r.k)}" style="cursor:${r.subs.length > 1 ? 'pointer' : 'default'}"><td><b>${r.subs.length > 1 ? '<span class="eb-tg">▸</span> ' : ''}${esc(r.n)}</b>${r.subs.length > 1 ? `<div class="eb-sub">${esc(r.subs.map((x) => x.n).join(', '))}</div>` : ''}</td>${line(r)}</tr>`
        + (r.subs.length > 1 ? r.subs.map((x) => `<tr class="eb-rc" data-p="${esc(r.k)}" hidden><td style="padding-left:28px">${esc(x.n)}</td>${line(x, true)}</tr>`).join('') : '')).join('')
        + `<tr class="eb-tot"><td><b>Total</b></td>${line(T)}</tr>`;
      out.push(tableWrap('Home Sampling — issuance by region', 'Riders on the roster against e-bikes issued. Click a region to see its Home Sampling regions.', head, rows.length ? body : '<tr><td colspan="10" class="hint">No data yet.</td></tr>',
        rows.some((r) => String(r.k).indexOf('hs:') === 0) ? '* Home Sampling region not yet placed in an e-bike region — add it in E-Bike Access & Settings → E-bike regions (e.g. put Lahore Center, North, South and DHA under “Lahore”).' : ''));
    }
    if (f.use !== 'home_sampling' && f.use !== 'other') {
      const cB = bikes.filter((b) => b.use_for === 'courier');
      const keys = new Set([...cB.map(bikeKey), ...EBR.list.filter((r) => r.active !== false && usesOk(r, 'courier') && r.use_for !== 'all' && (!f.reg || r.id === f.reg)).map((r) => r.id)]);
      const rows = [...keys].map((k) => {
        const rb = cB.filter((b) => bikeKey(b) === k); const ri = rb.map((b) => d.openIssue.get(b.id)).filter(Boolean);
        const people = ri.filter((i) => i.kind === 'courier').reduce((a, i) => a + holderCount(i), 0), tot = +((ebrById(k) || {}).couriers_total) || 0;
        return { k, n: nameOf(k), tot, people, one: ri.filter((i) => i.kind === 'courier' && holderCount(i) === 1).length, two: ri.filter((i) => i.kind === 'courier' && holderCount(i) === 2).length, iss: rb.filter((b) => b.status === 'issued').length, stock: rb.filter((b) => b.status === 'in_stock').length, rep: rb.filter((b) => b.status === 'in_repair').length };
      }).sort((a, b) => b.iss - a.iss || a.n.localeCompare(b.n));
      const T = rows.reduce((a, r) => ({ tot: a.tot + r.tot, people: a.people + r.people, one: a.one + r.one, two: a.two + r.two, iss: a.iss + r.iss, stock: a.stock + r.stock, rep: a.rep + r.rep }), { tot: 0, people: 0, one: 0, two: 0, iss: 0, stock: 0, rep: 0 });
      const line = (r) => `<td class="n">${r.tot ? n0(r.tot) : '—'}</td><td class="n">${n0(r.people)}</td><td class="n"><b>${r.tot ? pct(r.people, r.tot) + '%' : '—'}</b></td><td class="n">${r.tot ? n0(Math.max(0, r.tot - r.people)) : '—'}</td><td class="n">${n0(r.iss)}</td><td class="n">${n0(r.one)} / ${n0(r.two)}</td><td class="n">${n0(r.stock)}</td><td class="n">${n0(r.rep)}</td>`;
      out.push(tableWrap('Couriers — issuance by region', 'Courier regions have their own names. Set each region’s total couriers in E-Bike Access & Settings.', '<th>Region</th><th class="n">Couriers (total)</th><th class="n">Couriers with e-bike</th><th class="n">% issued</th><th class="n">Pending</th><th class="n">Bikes issued</th><th class="n">1 / 2 couriers per bike</th><th class="n">In hand</th><th class="n">In repair</th>',
        rows.length ? rows.map((r) => `<tr><td><b>${esc(r.n)}</b></td>${line(r)}</tr>`).join('') + `<tr class="eb-tot"><td><b>Total</b></td>${line(T)}</tr>` : '<tr><td colspan="9" class="hint">No courier bikes yet.</td></tr>'));
    }
    return out.join('');
  }
  async function pageDash() {
    const d = E.d; const main = document.getElementById('main-content');
    const f = E.f;
    const bikes = d.bikes.filter((b) => bikeMatch(b, { ...f, q: '', st: '' }));
    const ids = new Set(bikes.map((b) => b.id));
    const iss = bikes.map((b) => d.openIssue.get(b.id)).filter(Boolean);
    const cnt = (s) => bikes.filter((b) => b.status === s).length;
    const toRiders = iss.filter((i) => i.kind === 'rider').length, toCour = iss.filter((i) => i.kind === 'courier').length, toOut = iss.filter((i) => i.kind === 'outside').length, toPool = iss.filter((i) => i.kind === 'pool').length;
    const courierPeople = iss.filter((i) => i.kind === 'courier').reduce((a, i) => a + holderCount(i), 0);
    // riders on the roster (the bike filters for region / city apply; company does not)
    const showRiders = f.use !== 'courier' && f.use !== 'other' && !(role() === 'courier_supervisor' && !E.acc);   // the Courier Supervisor sees couriers only
    const rEb = (r) => (hsToEb(r.region_id, 'home_sampling') || {}).id || null;
    const roster = (E.roster || []).filter((r) => (!f.reg || r.region_id === f.reg || rEb(r) === f.reg) && (!f.city || lc(r.city) === lc(f.city)));
    const withBike = new Set(); d.issues.forEach((i) => { if (!i.returned_date) { if (i.holder1_id) withBike.add(i.holder1_id); if (i.holder2_id) withBike.add(i.holder2_id); } });
    const covered = roster.filter((r) => withBike.has(r.id)).length;
    const ct = d.set.courier_total || {};
    const courRegs = EBR.list.filter((r) => r.active !== false && usesOk(r, 'courier') && (!f.reg || r.id === f.reg));
    const courByRegs = courRegs.reduce((a, r) => a + (+r.couriers_total || 0), 0);
    const courTotal = courByRegs || (f.city ? (+ct[f.city] || 0) : (+ct._all || Object.keys(ct).filter((k) => k !== '_all').reduce((a, k) => a + (+ct[k] || 0), 0)));
    const stockBy = (u) => bikes.filter((b) => b.status === 'in_stock' && (u == null ? !b.use_for : b.use_for === u)).length;
    const outsidePeople = iss.filter((i) => i.kind === 'outside').reduce((a, i) => a + holderCount(i), 0);
    const openF = d.faults.filter((x) => ids.has(x.bike_id) && ['reported', 'at_ho', 'at_factory'].includes(x.status));
    // billing: latest month that has bills
    const bl = d.bills.filter((b) => ids.has(b.bike_id));
    const months = [...new Set(bl.map((b) => String(b.month).slice(0, 7)))].sort();
    const lastM = months[months.length - 1];
    const sumM = (m) => bl.filter((b) => String(b.month).slice(0, 7) === m).reduce((a, b) => ({ amt: a.amt + (+b.amount || 0), km: a.km + (+b.km || 0) }), { amt: 0, km: 0 });
    const last = lastM ? sumM(lastM) : { amt: 0, km: 0 };
    const rates = await fuelRates();
    let saveLast = 0;
    if (lastM) bl.filter((b) => String(b.month).slice(0, 7) === lastM).forEach((b) => { const bk = d.bikeById.get(b.bike_id) || {}; saveLast += (+b.km || 0) * rateFor(rates, bk.use_for, lastM).rate - (+b.amount || 0); });
    const expTot = d.exps.filter((x) => !x.bike_id || ids.has(x.bike_id)).reduce((a, x) => a + (+x.amount || 0), 0) + d.faults.filter((x) => ids.has(x.bike_id)).reduce((a, x) => a + (+x.cost || 0), 0);
    const issuedN = cnt('issued');
    const k = (label, val, sub, cls, go) => `<div class="eb-k ${cls || ''}" ${go ? `data-go="${go}"` : ''}><small>${label}</small><b>${val}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;

    // company cards
    const coCards = d.companies.filter((c) => !f.co || c.id === f.co).map((c) => {
      const cb = bikes.filter((b) => b.company_id === c.id); const cids = new Set(cb.map((b) => b.id));
      const amt = bl.filter((b) => cids.has(b.bike_id)).reduce((a, b) => a + (+b.amount || 0), 0);
      return `<div class="eb-card"><div class="eb-co">${logo(c, 44)}<div style="min-width:0"><b style="color:inherit">${esc(c.name)}</b><div class="eb-sub">${n0(cb.length)} bikes · bills ${rs(amt)}</div></div></div>
        <div class="eb-co" style="margin-top:10px"><div class="nums"><div><b>${cb.filter((b) => b.status === 'issued').length}</b><small>Issued</small></div><div><b>${cb.filter((b) => b.status === 'in_stock').length}</b><small>In stock</small></div><div><b>${cb.filter((b) => b.status === 'in_repair').length}</b><small>Repair</small></div><div><b>${cb.filter((b) => b.status === 'retired').length}</b><small>Retired</small></div></div></div></div>`;
    }).join('');
    // region table
    const regIds = [...new Set([...bikes.map((b) => b.region_id), ...(showRiders ? roster.map((r) => r.region_id) : [])].filter(Boolean))];
    const regRows = regIds.map((id) => {
      const rb = bikes.filter((b) => b.region_id === id); const rr = roster.filter((r) => r.region_id === id);
      const cov = rr.filter((r) => withBike.has(r.id)).length;
      const ri = rb.map((b) => d.openIssue.get(b.id)).filter(Boolean);
      return { n: regName(id) || '—', riders: rr.length, cov, pend: rr.length - cov, bikes: rb.length, iss: rb.filter((b) => b.status === 'issued').length, stock: rb.filter((b) => b.status === 'in_stock').length, rep: rb.filter((b) => b.status === 'in_repair').length, cour: ri.filter((i) => i.kind === 'courier').length, rid: ri.filter((i) => i.kind === 'rider').length };
    }).sort((a, b) => b.bikes - a.bikes || b.riders - a.riders);
    const cityIds = [...new Set([...bikes.map((b) => b.city || '(no city)'), ...(showRiders ? roster.map((r) => r.city || '(no city)') : [])])];
    const cityRows = cityIds.map((c) => {
      const cb = bikes.filter((b) => (b.city || '(no city)') === c); const cr = roster.filter((r) => (r.city || '(no city)') === c);
      const ci = cb.map((b) => d.openIssue.get(b.id)).filter(Boolean);
      return { n: c, riders: cr.length, cov: cr.filter((r) => withBike.has(r.id)).length, bikes: cb.length, iss: ci.length, rid: ci.filter((i) => i.kind === 'rider').length, cour: ci.filter((i) => i.kind === 'courier').length, stock: cb.filter((b) => b.status === 'in_stock').length, rep: cb.filter((b) => b.status === 'in_repair').length, ct: +ct[c] || 0 };
    }).sort((a, b) => b.bikes - a.bikes || b.riders - a.riders);
    const trend = months.slice(-8).map((m) => [m, sumM(m)]);
    const tMax = Math.max(1, ...trend.map((x) => x[1].amt));
    const tot = issuedN || 1;
    const logs = full() || role() === 'admin' ? await sb.from('ebike_log').select('*').order('at', { ascending: false }).limit(12).then((r) => r.data || [], () => []) : [];

    main.innerHTML = `
      <div class="eb-head"><p class="hint" style="margin:0">Live position of the e-bike project. Use the buttons to look at one company, riders or couriers, a region or a city.</p>
        <div class="eb-logos">${d.companies.map((c) => logo(c, 30)).join('')}</div></div>
      ${filterBar(d)}
      <div class="eb-kpis">
        ${k('Total e-bikes', n0(bikes.length), `${n0(cnt('retired'))} retired`, 'hero', 'all')}
        ${k('Issued', n0(issuedN), pct(issuedN, bikes.length - cnt('retired')) + '% of usable bikes', '', 'issued')}
        ${f.use !== 'courier' ? k('In hand — Home Sampling', n0(stockBy('home_sampling')), 'ready to issue to riders', 'good', 'in_stock') : ''}
        ${f.use !== 'home_sampling' ? k('In hand — Courier', n0(stockBy('courier')), 'ready to issue to couriers', 'good', 'in_stock') : ''}
        ${stockBy('other') ? k('In hand — Other', n0(stockBy('other')), '', 'good', 'in_stock') : ''}
        ${stockBy(null) ? k('In hand — not decided', n0(stockBy(null)), '“Used for” is chosen when issuing', 'good', 'in_stock') : ''}
        ${k('In repair', n0(cnt('in_repair')), `${n0(openF.length)} open faults`, cnt('in_repair') ? 'warn' : '', 'in_repair')}
        ${showRiders ? k('Riders on roster', n0(roster.length), `${n0(covered)} have an e-bike (${pct(covered, roster.length)}%)`) : ''}
        ${showRiders ? k('Riders pending', n0(roster.length - covered), 'on roster, no e-bike yet', roster.length - covered ? 'warn' : 'good') : ''}
        ${showRiders ? k('Other staff with e-bike', n0(outsidePeople), 'not on the roster') : ''}
        ${f.use !== 'home_sampling' ? k('Couriers with e-bike', n0(courierPeople), `${n0(toCour)} bikes (1 or 2 per bike)`) : ''}
        ${f.use !== 'home_sampling' ? k('Couriers pending', courTotal ? n0(Math.max(0, courTotal - courierPeople)) : '—', courTotal ? `of ${n0(courTotal)} couriers` : 'set the courier total in Settings', courTotal && courTotal > courierPeople ? 'warn' : '') : ''}
        ${k('Last bill month', lastM ? rs(last.amt) : '—', lastM ? `${ymLabel(lastM)} · ${n0(last.km)} km · Rs ${n2(last.km ? last.amt / last.km : 0)}/km` : 'no bills yet')}
        ${k('Saving vs fuel', lastM ? rs(saveLast) : '—', lastM ? ymLabel(lastM) + ' — same KM on fuel bikes' : '', saveLast > 0 ? 'good' : saveLast < 0 ? 'bad' : '')}
      </div>
      <div class="eb-grid">${coCards}</div>
      <div class="eb-grid">
        <div class="eb-card"><h3>Issuance — who has the bikes</h3>${hb([['Roster riders', toRiders, toRiders + ' · ' + pct(toRiders, tot) + '%'], ['Couriers', toCour, toCour + ' · ' + pct(toCour, tot) + '%', 'a'], ['Staff not on roster', toOut, toOut + ' · ' + pct(toOut, tot) + '%', 'g'], ['Kept by office', toPool, toPool + ' · ' + pct(toPool, tot) + '%', 'x']], Math.max(1, toRiders, toCour, toOut, toPool))}</div>
        <div class="eb-card"><h3>Bike status</h3>${hb([['Issued', issuedN, null], ['In hand (stock)', cnt('in_stock'), null, 'g'], ['In repair', cnt('in_repair'), null, 'a'], ['Retired', cnt('retired'), null, 'x']], Math.max(1, bikes.length))}</div>
        <div class="eb-card"><h3>Monthly bills (last ${trend.length || 0} months)</h3>${trend.length ? `<div class="eb-cols">${trend.map(([m, v]) => `<div title="${ymLabel(m)}: ${rs(v.amt)} · ${n0(v.km)} km"><b>${v.amt >= 1e5 ? n1(v.amt / 1e5) + 'L' : n0(v.amt / 1000) + 'k'}</b><i style="height:${Math.round((v.amt / tMax) * 100)}%"></i><small>${ymLabel(m).replace(' 20', " '")}</small></div>`).join('')}</div>` : '<p class="hint">No bills saved yet.</p>'}
          <div class="eb-sub" style="margin-top:8px">All costs so far: bills ${rs(bl.reduce((a, b) => a + (+b.amount || 0), 0))} · other expenses & repairs ${rs(expTot)}</div></div>
        <div class="eb-card"><h3>Faults</h3>${hb(['reported', 'at_ho', 'at_factory'].map((s) => [FST[s][0], openF.filter((x) => x.status === s).length, null, s === 'reported' ? 'r' : 'a']).concat([['Repaired (all time)', d.faults.filter((x) => ids.has(x.bike_id) && x.status === 'repaired').length, null, 'g']]), Math.max(1, ...['reported', 'at_ho', 'at_factory', 'repaired'].map((s) => d.faults.filter((x) => ids.has(x.bike_id) && x.status === s).length)))}
          ${openF.length ? `<div class="eb-sub" style="margin-top:8px">Oldest open fault: ${n0(Math.max(...openF.map((x) => (Date.now() - new Date(x.reported_date).getTime()) / 864e5)))} days</div>` : ''}</div>
      </div>
      ${regionTables(bikes, roster, withBike, showRiders, f)}
      <div class="eb-card" style="margin-bottom:14px"><h3>City-wise</h3><div class="eb-tw free"><table class="eb-t"><thead><tr><th>City</th>${showRiders ? '<th class="n">Riders on roster</th><th class="n">With e-bike</th><th class="n">% covered</th>' : ''}<th class="n">E-bikes</th><th class="n">Issued</th><th class="n">To riders</th><th class="n">To couriers</th>${f.use !== 'home_sampling' ? '<th class="n">Couriers (total)</th>' : ''}<th class="n">In stock</th><th class="n">In repair</th><th class="n">% of all issued</th></tr></thead>
        <tbody>${cityRows.map((r) => `<tr><td>${esc(r.n)}</td>${showRiders ? `<td class="n">${n0(r.riders)}</td><td class="n">${n0(r.cov)}</td><td class="n">${pct(r.cov, r.riders)}%</td>` : ''}<td class="n">${n0(r.bikes)}</td><td class="n">${n0(r.iss)}</td><td class="n">${n0(r.rid)}</td><td class="n">${n0(r.cour)}</td>${f.use !== 'home_sampling' ? `<td class="n">${r.ct ? n0(r.ct) : '—'}</td>` : ''}<td class="n">${n0(r.stock)}</td><td class="n">${n0(r.rep)}</td><td class="n">${pct(r.iss, issuedN)}%</td></tr>`).join('') || '<tr><td colspan="12" class="hint">No data yet.</td></tr>'}</tbody></table></div>
        <p class="eb-sub" style="margin:8px 0 0">A rider’s city is the Sub-region / City of his roster entry. A bike’s city is the one saved on the bike.</p></div>
      ${logs.length ? `<div class="eb-card"><h3>Latest activity <button class="btn outline small" type="button" id="eb-alllog" style="margin-left:auto">Full log</button></h3><div class="eb-log">${logs.map(logRow).join('')}</div></div>` : ''}`;
    wireBar(() => pageDash());
    main.querySelectorAll('.eb-k[data-go]').forEach((x) => { x.onclick = () => { E.f.st = x.dataset.go === 'all' ? '' : x.dataset.go; navigateTo('eb_bikes'); }; });
    const al = document.getElementById('eb-alllog'); if (al) al.onclick = () => openLog(null);
    main.querySelectorAll('.eb-rp').forEach((tr) => { tr.onclick = () => { const kids = main.querySelectorAll(`.eb-rc[data-p="${CSS.escape(tr.dataset.k)}"]`); if (!kids.length) return; const open = kids[0].hidden; kids.forEach((x) => { x.hidden = !open; }); const t = tr.querySelector('.eb-tg'); if (t) t.textContent = open ? '▾' : '▸'; }; });
  }

  // ---------------------------------------------------------------- LOG
  const F_LABEL = { reg_no: 'Reg no', engine_no: 'Engine no', chassis_no: 'Chassis no', battery_no: 'Battery no', status: 'Status', use_for: 'Used for', region_id: 'Region', city: 'City', model: 'Model', color: 'Colour', remark: 'Remark', company_id: 'Company', purchase_cost: 'Cost', monthly_rent: 'Monthly rent', received_date: 'Received', amount: 'Amount', km: 'KM', paid: 'Paid', bill_no: 'Bill no', cost: 'Repair cost', outcome: 'Outcome' };
  function val(k, v) {
    if (v == null || v === '') return '—';
    if (k === 'status') return (ST[v] || FST[v] || [v])[0];
    if (k === 'use_for') return (USE[v] || [v])[0];
    if (k === 'region_id') return regName(v) || v;
    if (k === 'company_id') return (E.d && E.d.coById.get(v) || {}).name || v;
    if (k === 'paid') return v ? 'Yes' : 'No';
    return String(v);
  }
  function logText(l) {
    const d = l.detail || {}; const b = E.d && E.d.bikeById.get(l.bike_id);
    const tag = b ? `<b>${esc(b.reg_no || b.chassis_no || 'bike')}</b> — ` : '';
    const ch = () => Object.keys(d).filter((k) => F_LABEL[k] && d[k] && typeof d[k] === 'object' && 'new' in d[k]).map((k) => `${F_LABEL[k]}: ${esc(val(k, d[k].old))} → ${esc(val(k, d[k].new))}`).join(' · ');
    switch (l.action) {
      case 'bike_added': return tag + `Bike added (${esc(val('use_for', d.use_for))}${d.city ? ', ' + esc(d.city) : ''})`;
      case 'bike_changed': return tag + (ch() || 'Details changed');
      case 'bike_deleted': return `Bike deleted: <b>${esc(d.reg_no || d.chassis_no || '')}</b>`;
      case 'issued': return tag + `Issued to ${esc(d.kind === 'pool' ? 'office (' + (d.managed_by || '') + ')' : [d.holder1_name, d.holder2_name].filter(Boolean).join(' & '))} <span class="eb-sub">(${esc(KIND[d.kind] || d.kind)})</span>`;
      case 'returned': return tag + `Taken back${d.return_note && d.return_note.new ? ': ' + esc(d.return_note.new) : ''}`;
      case 'fault_reported': return tag + `Fault reported: ${esc(d.fault || '')}`;
      case 'bill_saved': { const m = d.month && (d.month.new || d.month); return tag + `Bill ${m ? esc(ymLabel(String(m).slice(0, 7))) : ''} ${ch() || ('Amount ' + esc(val('amount', d.amount)) + ' · KM ' + esc(val('km', d.km)))}`; }
      case 'expense_saved': return tag + `Expense: ${esc(d.kind || '')} ${d.amount != null ? rs(d.amount && d.amount.new != null ? d.amount.new : d.amount) : ''}`;
      default:
        if (/^fault_/.test(l.action)) { const s = l.action.slice(6); return tag + `Repair: ${esc((FST[s] || [s])[0])}${ch() ? ' · ' + ch() : ''}`; }
        return tag + esc(l.action.replace(/_/g, ' ')) + (ch() ? ' · ' + ch() : '');
    }
  }
  const logRow = (l) => `<div><small>${fdt(l.at)}<br>${esc(l.by_name || '')}</small><span>${logText(l)}</span></div>`;
  async function openLog(bikeId) {
    const b = bikeId && E.d.bikeById.get(bikeId);
    openModal(`<h2 style="margin-top:0">${b ? 'History · ' + esc(b.reg_no || b.chassis_no || '') : 'E-bike activity log'}</h2><div id="eb-lg">Loading…</div>`);
    let q = sb.from('ebike_log').select('*').order('at', { ascending: false }).limit(b ? 500 : 400);
    if (b) q = q.eq('bike_id', bikeId);
    const { data, error } = await q;
    const box = document.getElementById('eb-lg'); if (!box) return;
    if (error) { box.innerHTML = `<p class="hint">${esc(err(error))}</p>`; return; }
    let extra = '';
    if (b) {
      const iss = E.d.issues.filter((i) => i.bike_id === bikeId).slice().reverse();
      extra = `<div class="eb-box"><h4>Who had it</h4>${iss.length ? `<table class="eb-t"><thead><tr><th>From</th><th>To</th><th>Holder</th><th>Type</th><th>Place</th></tr></thead><tbody>${iss.map((i) => `<tr><td>${fd(i.issued_date)}</td><td>${i.returned_date ? fd(i.returned_date) : '<span class="eb-good">now</span>'}</td><td class="w">${esc(holders(i))}</td><td>${esc(KIND[i.kind] || i.kind)}</td><td>${esc([ebName(i.eb_region_id) || regName(i.region_id), i.city].filter(Boolean).join(' · '))}</td></tr>`).join('')}</tbody></table>` : '<p class="hint" style="margin:0">Never issued.</p>'}</div>`;
    }
    box.innerHTML = extra + `<div class="eb-log">${(data || []).map(logRow).join('') || '<p class="hint">No changes logged yet.</p>'}</div>`;
  }

  // ---------------------------------------------------------------- BIKES & ISSUANCE
  async function pageBikes() {
    const d = E.d; const main = document.getElementById('main-content');
    const top = document.getElementById('topbar-actions');
    top.innerHTML = canAdd() ? '<button class="btn" type="button" id="eb-add">+ Add e-bike</button>' : '';
    const ab = document.getElementById('eb-add'); if (ab) ab.onclick = () => editBike(null);
    const list = d.bikes.filter((b) => bikeMatch(b)).sort((a, b) => String(a.reg_no || '~').localeCompare(String(b.reg_no || '~')));
    const base = d.bikes.filter((b) => bikeMatch(b, { ...E.f, st: '' }));
    const c = (s) => base.filter((b) => b.status === s).length;
    if (!E.bsel) E.bsel = new Set();
    [...E.bsel].forEach((id) => { if (!d.bikeById.get(id)) E.bsel.delete(id); });
    const lastUp = (() => { const t = d.bikes.filter((b) => b.upload_batch && b.uploaded_at); if (!t.length) return null; const top = t.reduce((a, b) => (b.uploaded_at > a.uploaded_at ? b : a)); return { batch: top.upload_batch, file: top.upload_file || '', at: top.uploaded_at, bikes: t.filter((b) => b.upload_batch === top.upload_batch) }; })();
    const kk = (label, v, st) => `<div class="eb-k ${E.f.st === st ? 'on' : ''} ${st === '' ? 'hero' : ''}" data-st="${st}"><small>${label}</small><b>${n0(v)}</b></div>`;
    main.innerHTML = `
      <div class="eb-kpis">${kk('All e-bikes', base.length, '')}${kk('Issued', c('issued'), 'issued')}${kk('In hand (stock)', c('in_stock'), 'in_stock')}${kk('In repair', c('in_repair'), 'in_repair')}${kk('Retired', c('retired'), 'retired')}</div>
      ${filterBar(d, { search: true, status: true })}
      <div class="eb-acts">
        ${canAdd() ? '<button class="btn outline small" type="button" id="eb-up">⬆ Upload bikes (Excel)</button>' : ''}
        <button class="btn outline small" type="button" id="eb-dl">⬇ Download Excel</button>${FX() ? FX().button('ebikes', () => refresh()) : ''}
        ${full() || role() === 'admin' ? '<button class="btn outline small" type="button" id="eb-lgall">🕘 Activity log</button>' : ''}
        ${isSuperAdmin() && lastUp ? `<button class="btn outline small" type="button" id="eb-undo" title="Delete the bikes added by the last Excel upload">🗑 Delete last upload (${n0(lastUp.bikes.length)})</button>` : ''}
        ${isSuperAdmin() ? `<button class="btn small" type="button" id="eb-bdel" style="background:#b3261e;border-color:#b3261e;color:#fff" ${E.bsel.size ? '' : 'disabled'}>🗑 Delete selected${E.bsel.size ? ' (' + E.bsel.size + ')' : ''}</button>` : ''}
        <span class="eb-sub" style="margin-left:auto;align-self:center">${n0(list.length)} shown</span>
      </div>
      <div class="eb-tw"><table class="eb-t"><thead><tr>${isSuperAdmin() ? `<th class="eb-ck"><input type="checkbox" id="eb-ball" title="Select all shown" ${list.length && list.slice(0, E.shown).every((b) => E.bsel.has(b.id)) ? 'checked' : ''}></th>` : ''}<th>Company</th><th>Reg no</th><th>Engine / Chassis no</th><th>Model</th><th>Used for</th><th>Status</th><th>With</th><th>Region · City</th><th>Since</th><th></th></tr></thead>
      <tbody>${list.slice(0, E.shown).map(row).join('') || '<tr><td colspan="10" class="hint" style="padding:18px">' + (d.bikes.length ? 'No e-bike matches these filters.' : 'No e-bikes yet.' + (canAdd() ? ' Use “+ Add e-bike” or “Upload bikes”.' : '')) + '</td></tr>'}</tbody></table></div>
      ${list.length > E.shown ? `<p style="text-align:center"><button class="btn outline small" type="button" id="eb-more">Show more (${list.length - E.shown} left)</button></p>` : ''}`;
    wireBar(() => pageBikes());
    main.querySelectorAll('.eb-k[data-st]').forEach((x) => { x.onclick = () => { E.f.st = x.dataset.st; pageBikes(); }; });
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    on('eb-up', upload); on('eb-dl', () => download(list)); on('eb-lgall', () => openLog(null));
    on('eb-more', () => { E.shown += 300; pageBikes(); });
    // v230: Super Admin — tick rows and delete them permanently; delete the bikes of the last Excel upload
    main.querySelectorAll('[data-bsel]').forEach((x) => { x.onchange = () => { x.checked ? E.bsel.add(x.dataset.bsel) : E.bsel.delete(x.dataset.bsel); pageBikes(); }; });
    on('eb-ball', () => {}); const ball = document.getElementById('eb-ball');
    if (ball) ball.onchange = () => { list.slice(0, E.shown).forEach((b) => (ball.checked ? E.bsel.add(b.id) : E.bsel.delete(b.id))); pageBikes(); };
    on('eb-bdel', () => delBikes([...E.bsel].map((id) => d.bikeById.get(id)).filter(Boolean), 'Delete ' + E.bsel.size + ' e-bike(s) permanently?'));
    on('eb-undo', () => delBikes(lastUp.bikes, `Delete the last upload?`, `File <b>${esc(lastUp.file || 'Excel')}</b>, uploaded ${esc(new Date(lastUp.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }))} — ${n0(lastUp.bikes.length)} bike(s).`));
    main.querySelectorAll('[data-a]').forEach((btn) => {
      btn.onclick = () => {
        const b = d.bikeById.get(btn.dataset.id); const a = btn.dataset.a;
        if (a === 'issue') issueBike(b); else if (a === 'iedit') issueBike(b, null, d.openIssue.get(b.id)); else if (a === 'back') takeBack(b); else if (a === 'edit') editBike(b); else if (a === 'log') openLog(b.id);
        else if (a === 'fault') faultForm(b, false); else if (a === 'del') delBike(b);
      };
    });
  }
  function row(b) {
    const i = E.d.openIssue.get(b.id); const w = canWrite(b);
    const acts = [];
    if (w && b.status === 'in_stock') acts.push(`<button class="btn small" type="button" data-a="issue" data-id="${b.id}">➜ Issue</button>`);
    if (w && b.status === 'issued') acts.push(`<button class="btn small outline" type="button" data-a="back" data-id="${b.id}">↩ Take back</button>`);
    if (w && i) acts.push(`<button class="btn small outline" type="button" data-a="iedit" data-id="${b.id}" title="Correct the issue details (person, date, region, odometer…)">✎ Issue</button>`);
    if (w && b.status !== 'retired' && !E.d.openFault.get(b.id)) acts.push(`<button class="btn small outline" type="button" data-a="fault" data-id="${b.id}">⚠ Fault</button>`);
    if (w) acts.push(`<button class="btn small outline" type="button" data-a="edit" data-id="${b.id}">✎</button>`);
    acts.push(`<button class="btn small outline" type="button" data-a="log" data-id="${b.id}" title="History">🕘</button>`);
    if (isSuperAdmin()) acts.push(`<button class="btn small outline" type="button" data-a="del" data-id="${b.id}" title="Delete">✕</button>`);
    const fl = E.d.openFault.get(b.id);
    return `<tr>${isSuperAdmin() ? `<td class="eb-ck"><input type="checkbox" data-bsel="${b.id}" ${E.bsel && E.bsel.has(b.id) ? 'checked' : ''} aria-label="Select"></td>` : ''}<td>${tLogo(coOf(b))}</td><td><b>${esc(b.reg_no || '—')}</b></td><td class="eb-mono">E ${esc(b.engine_no || '—')}<div>C ${esc(b.chassis_no || '—')}</div></td><td>${esc(b.model || '—')}${b.color ? `<div class="eb-sub">${esc(b.color)}</div>` : ''}</td>
      <td>${b.use_for ? chip(USE, b.use_for) : '<span class="eb-chip x" title="Choose it when the bike is issued">Not decided</span>'}</td><td>${chip(ST, b.status)}${fl ? `<div class="eb-sub" title="${esc(fl.fault)}">⚠ ${esc((FST[fl.status] || [''])[0])}</div>` : ''}</td>
      <td class="w">${i ? `${esc(holders(i))}<div class="eb-sub">${esc(KIND[i.kind] || '')}${i.holder1_emp ? ' · ' + esc([i.holder1_emp, i.holder2_emp].filter(Boolean).join(' & ')) : ''}</div>` : '<span class="eb-sub">—</span>'}</td>
      <td>${esc(placeName(b) || '—')}<div class="eb-sub">${esc(b.city || '')}</div></td><td>${i ? fd(i.issued_date) : b.received_date ? '<span class="eb-sub">recv. </span>' + fd(b.received_date) : '—'}</td><td class="acts">${acts.join('')}</td></tr>`;
  }
  function regionOpts(sel, any) {
    return (any ? '<option value="">—</option>' : '') + regAll().filter((r) => r.active !== false || r.id === sel).map((r) => `<option value="${r.id}" ${r.id === sel ? 'selected' : ''}>${esc(r.name)}</option>`).join('');
  }
  const cityList = () => `<datalist id="eb-cities">${cities(E.d).map((c) => `<option value="${esc(c)}">`).join('')}</datalist>`;
  // v187: region + city picker. With e-bike regions (migration_86): the project's own regions and their cities, with
  // "+ Add a new region…" (Super Admin / Inventory Coordinator) and "+ Add a new city…". Without: the old Home Sampling region box.
  function placeHtml(px, hsSel, city) {
    if (!EBR.ok) return `<div class="eb-two"><div class="form-row"><label>Region</label><select id="${px}-rg">${regionOpts(hsSel, true)}</select></div><div class="form-row"><label>City</label><input id="${px}-city" list="eb-cities" value="${esc(city || '')}"></div></div>`;
    return `<div class="eb-two"><div class="form-row"><label>Region</label><select id="${px}-eb" class="fh-nopill"></select></div><div class="form-row"><label>City / sub-area</label><select id="${px}-cs" class="fh-nopill"></select></div></div>`;
  }
  function wirePlace(px, useFn, ebId, city) {
    const $ = (x) => document.getElementById(x);
    if (!EBR.ok) return { get: () => ({ region_id: $(px + '-rg').value || null, city: ($(px + '-city').value || '').trim() || null }), set: (_e, c, hs) => { if (hs) $(px + '-rg').value = hs; $(px + '-city').value = c || ''; } };
    const rg = $(px + '-eb'), cs = $(px + '-cs'); let extra = [];
    const fillC = (sel) => {
      const list = [...new Set([...ebCities(rg.value), ...extra])]; if (sel && !list.includes(sel)) list.unshift(sel);
      cs.innerHTML = '<option value="">— Choose —</option>' + list.map((c) => `<option ${c === sel ? 'selected' : ''}>${esc(c)}</option>`).join('') + '<option value="__new">+ Add a new city / sub-area…</option>';
    };
    const fillR = (sel, c) => {
      const list = ebrFor(useFn()); if (sel && !list.some((r) => r.id === sel) && ebrById(sel)) list.unshift(ebrById(sel));
      rg.innerHTML = '<option value="">— Choose —</option>' + list.map((r) => `<option value="${r.id}" ${r.id === sel ? 'selected' : ''}>${esc(r.name)}</option>`).join('') + (full() ? '<option value="__new">+ Add a new region…</option>' : '');
      fillC(c);
    };
    rg.onchange = async () => {
      if (rg.value !== '__new') { fillC(''); return; }
      const name = (prompt('Name of the new region (e.g. Lahore, Karachi, Islamabad):') || '').trim();
      if (!name) { fillR('', ''); return; }
      const use = useFn() || 'all';
      const { data, error } = await sb.from('ebike_regions').insert({ name, use_for: use }).select('*').single();
      if (error) { toast(/unique|duplicate/i.test(error.message || '') ? 'This region already exists' : err(error)); fillR('', ''); return; }
      EBR.list.push(data); toast('Region added — add its cities and Home Sampling regions later in E-Bike Access & Settings'); fillR(data.id, '');
    };
    cs.onchange = async () => {
      if (cs.value !== '__new') return;
      const name = (prompt('Name of the new city / sub-area:') || '').trim();
      if (!name) { fillC(''); return; }
      const r = ebrById(rg.value);
      if (r && full()) { const cities = [...new Set([...(r.cities || []), name])]; const { error } = await sb.from('ebike_regions').update({ cities }).eq('id', r.id); if (!error) r.cities = cities; }
      else extra.push(name);
      fillC(name);
    };
    fillR(ebId, city);
    return {
      get: () => ({ eb_region_id: rg.value && rg.value !== '__new' ? rg.value : null, city: cs.value && cs.value !== '__new' ? cs.value : null }),
      set: (eb, c) => fillR(eb, c),
      refill: () => fillR(rg.value && rg.value !== '__new' ? rg.value : '', cs.value && cs.value !== '__new' ? cs.value : '')
    };
  }
  // v208: colours (Red, Blue, Black + the Super Admin's own, ebike_settings key 'colours'); JBR app login; registration like fuel bikes
  const COLOURS = () => { const extra = Array.isArray(E.d && E.d.set && E.d.set.colours) ? E.d.set.colours : []; return [...new Set(['Red', 'Blue', 'Black', ...extra].map((c) => String(c).trim()).filter(Boolean))]; };
  const isJbr = (coId) => { const c = E.d.coById.get(coId) || {}; return /jbr/i.test((c.code || '') + ' ' + (c.name || '')); };
  const FX = () => window.FHF;
  if (window.FHF) window.FHF.def('ebikes', 'E-bikes', [['company', 'Company', { req: true }], ['reg_no', 'Reg no', { req: true }], ['engine_no', 'Engine no', { req: true }], ['chassis_no', 'Chassis no', { req: true }], ['battery_no', 'Battery no'],
    ['model', 'Model', { req: true }], ['colour', 'Colour'], ['used_for', 'Used for'], ['status', 'Status', { tpl: false }], ['issued_to', 'Issued to', { tpl: false }], ['issue_type', 'Issue type', { tpl: false }], ['emp', 'Employee ID(s)', { tpl: false }],
    ['mobile', 'Mobile(s)', { tpl: false }], ['issued_on', 'Issued on', { tpl: false }], ['region', 'Region'], ['hs_region', 'Home Sampling region', { tpl: false }], ['city', 'City'], ['received_on', 'Received on'],
    ['purchase_cost', 'Purchase cost', { tpl: false }], ['monthly_rent', 'Monthly rent', { tpl: false }], ['open_fault', 'Open fault', { tpl: false }], ['remark', 'Remark']]);
  async function editBike(b) {
    const d = E.d; const uses = b ? Object.keys(USE) : useChoices();
    let lg = null; if (b) { try { const r = await sb.from('ebike_logins').select('login_name, username, password').eq('bike_id', b.id).maybeSingle(); if (!r.error) lg = r.data; } catch (_e) {} }
    const cols = COLOURS(); if (b && b.color && !cols.some((c) => lc(c) === lc(b.color))) cols.push(b.color);
    openModal(`<h2 style="margin-top:0">${b ? 'Edit e-bike' : 'Add e-bike to stock'}</h2>${cityList()}
      <form id="eb-ef">
        <div class="eb-two"><div class="form-row"><label>Company</label><select id="eb-co" required>${d.companies.filter((c) => c.active !== false || (b && c.id === b.company_id)).map((c) => `<option value="${c.id}" ${b && b.company_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
          <div class="form-row"><label>Used for</label><select id="eb-use"><option value="" ${b && !b.use_for ? 'selected' : ''}>— Not decided (choose when issuing) —</option>${uses.map((k) => `<option value="${k}" ${b && b.use_for === k ? 'selected' : ''}>${USE[k][0]}</option>`).join('')}</select></div></div>
        <div class="eb-three"><div class="form-row"><label>Registration no</label><input id="eb-reg" value="${esc(b ? b.reg_no : '')}" placeholder="e.g. LEA-1234" title="Same format as fuel bikes: 1–3 letters, a dash, 1–4 numbers (e.g. LEA-1234)"></div>
          <div class="form-row"><label>Engine / motor no</label><input id="eb-eng" value="${esc(b ? b.engine_no : '')}" required></div>
          <div class="form-row"><label>Chassis no</label><input id="eb-chs" value="${esc(b ? b.chassis_no : '')}" required></div></div>
        <div class="eb-three"><div class="form-row"><label>Model</label><input id="eb-mod" value="${esc(b ? b.model : '')}"></div>
          <div class="form-row"><label>Colour</label><select id="eb-col"><option value="">— Choose —</option>${cols.map((c) => `<option value="${esc(c)}" ${b && lc(b.color) === lc(c) ? 'selected' : ''}>${esc(c)}</option>`).join('')}${isSuperAdmin() ? '<option value="__new">+ Add a colour…</option>' : ''}</select></div>
          <div class="form-row"><label>Battery no <span class="eb-sub">(optional)</span></label><input id="eb-bat" value="${esc(b ? b.battery_no : '')}"></div></div>
        <div class="eb-box" id="eb-lgbox" style="display:none"><h4>🔑 JBR app login of this bike</h4>
          <div class="eb-three eb-lg3"><div class="form-row"><label>Login name</label><input id="eb-lgn" value="${esc(lg ? lg.login_name || '' : '')}" autocomplete="off"></div>
            <div class="form-row"><label>Username</label><input id="eb-lgu" value="${esc(lg ? lg.username || '' : '')}" autocomplete="off"></div>
            <div class="form-row"><label>Password</label><div style="display:flex;gap:6px"><input id="eb-lgp" type="password" value="${esc(lg ? lg.password || '' : '')}" autocomplete="new-password" style="flex:1"><button class="btn small outline" type="button" id="eb-lgs" title="Show or hide the password">Show</button></div></div></div>
          <p class="hint" style="margin:0">Only people who manage this bike can see these. Riders cannot.</p></div>
        ${placeHtml('eb-pl', b && b.region_id, b ? b.city : '')}
        <div class="eb-two"><div class="form-row"><label>Received at CL on</label><input type="date" id="eb-rd" value="${esc(b ? b.received_date || '' : today())}" max="${today()}"></div>
          <div class="form-row"><label>Issued to rider on</label><input value="${esc(b && d.openIssue.get(b.id) ? fd(d.openIssue.get(b.id).issued_date) : 'Set when issued')}" disabled></div></div>
        <p class="hint" style="margin:-4px 0 8px">The monthly rent is not kept here: it can change every month, so it comes from <b>Billing → Charges schedule</b> and each month's bill.</p>
        <div class="form-row"><label>Receiving note / remark</label><input id="eb-rm" value="${esc(b ? b.remark || b.received_note || '' : '')}" placeholder="e.g. received with charger and 2 keys"></div>
        ${FX() ? FX().formHtml('ebikes', b && b.extra) : ''}
        ${b && full() ? `<div class="form-row"><label>Status</label><select id="eb-st">${Object.keys(ST).map((k) => `<option value="${k}" ${b.status === k ? 'selected' : ''}>${ST[k][0]}</option>`).join('')}</select><p class="hint" style="margin:4px 0 0">Normally the status changes by itself (Issue, Take back, Repairs). Change it here only to correct a mistake.</p></div>` : ''}
        <button class="btn-primary" type="submit" id="eb-go">${b ? 'Save' : 'Add to stock'}</button>
      </form>`);
    const $ = (x) => document.getElementById(x);
    const pl = wirePlace('eb-pl', () => $('eb-use').value, b ? ebOf(b) : '', b ? b.city : '');
    $('eb-use').onchange = () => pl.refill && pl.refill();
    const showLg = () => { $('eb-lgbox').style.display = isJbr($('eb-co').value) || (lg && (lg.username || lg.password || lg.login_name)) ? '' : 'none'; };
    $('eb-co').addEventListener('change', showLg); showLg();
    $('eb-lgs').onclick = () => { const i = $('eb-lgp'); i.type = i.type === 'password' ? 'text' : 'password'; $('eb-lgs').textContent = i.type === 'password' ? 'Show' : 'Hide'; };
    $('eb-col').onchange = async () => {
      if ($('eb-col').value !== '__new') return;
      const nmv = (prompt('New colour name (e.g. Grey, White):') || '').trim(); const sel = $('eb-col');
      if (!nmv) { sel.value = ''; return; }
      if (!COLOURS().some((c) => lc(c) === lc(nmv))) {
        const next = [...new Set([...(Array.isArray(E.d.set.colours) ? E.d.set.colours : []), nmv])];
        const { error } = await sb.from('ebike_settings').upsert({ key: 'colours', value: next, updated_at: new Date().toISOString() });
        if (error) { toast(err(error)); sel.value = ''; return; }
        E.d.set.colours = next; toast(`Colour “${nmv}” added for everyone`);
      }
      const o = document.createElement('option'); o.value = nmv; o.textContent = nmv; sel.insertBefore(o, sel.querySelector('option[value="__new"]')); sel.value = nmv;
    };
    $('eb-ef').onsubmit = async (ev) => {
      ev.preventDefault();
      const t = (x) => ($(x).value || '').trim() || null;
      // registration: the fuel-bike format (ABC-1234); the Super Admin may keep another format as an exception
      let reg = t('eb-reg');
      if (reg && !(b && reg === b.reg_no)) {
        const f = typeof fhBikeFmt === 'function' ? fhBikeFmt(reg) : '';
        if (f) reg = f;
        else if (isSuperAdmin()) { if (!confirm(`“${reg}” is not in the usual format (1–3 letters, a dash, 1–4 numbers, e.g. LEA-1234).\n\nSave it anyway as an exception?`)) return; }
        else { toast('Registration must look like LEA-1234 (1–3 letters, a dash, 1–4 numbers). Ask the Super Admin for another format.'); return; }
      }
      const colv = $('eb-col').value === '__new' ? null : ($('eb-col').value || null);
      const p = { company_id: $('eb-co').value, use_for: $('eb-use').value || null, reg_no: reg, engine_no: t('eb-eng'), chassis_no: t('eb-chs'), model: t('eb-mod'), color: colv, battery_no: t('eb-bat'), ...pl.get(), received_date: $('eb-rd').value || null, remark: t('eb-rm') };
      if (FX() && FX().extras('ebikes').length) p.extra = FX().formRead('ebikes', $('eb-ef'), b && b.extra);
      if (b && $('eb-st')) p.status = $('eb-st').value;
      if (b && b.status === 'issued' && p.status && p.status !== 'issued' && E.d.openIssue.get(b.id)) { toast('Use “Take back” to bring an issued bike back to stock.'); return; }
      const dup = (k, label) => p[k] && E.d.bikes.some((x) => x.id !== (b && b.id) && lc(x[k]) === lc(p[k])) ? label : null;
      const d1 = dup('reg_no', 'registration') || dup('engine_no', 'engine') || dup('chassis_no', 'chassis');
      if (d1) { toast(`This ${d1} number is already in the list.`); return; }
      if (b) {   // v218: show what changes on a saved bike before saving
        const LBL = { company_id: ['Company', (v) => (E.d.coById.get(v) || {}).name || v], use_for: ['Used for', (v) => (USE[v] || [v])[0]], reg_no: 'Registration no', engine_no: 'Engine no', chassis_no: 'Chassis no', model: 'Model', color: 'Colour', battery_no: 'Battery no', eb_region_id: ['Region', (v) => ebName(v) || v], region_id: ['Home Sampling region', (v) => regName(v) || v], city: 'City', received_date: ['Received on', fd], remark: 'Remark', status: ['Status', (v) => (ST[v] || [v])[0]] };
        const ch = fhDiff(b, p, LBL);
        const hist = E.d.bills.filter((x) => x.bike_id === b.id).length, iss = E.d.issues.filter((x) => x.bike_id === b.id).length;
        const big = ch.some((c) => ['Company', 'Used for'].includes(c.what));
        if (ch.length && !(await fhReview({ title: 'Check before changing this bike', intro: `E-bike <b>${esc(b.reg_no || b.chassis_no || '')}</b>${hist || iss ? ` already has ${hist} bill(s) and ${iss} issue record(s).` : '.'}`, rows: ch,
          warn: big && (hist || iss) ? 'Changing the company or “used for” also moves this bike’s old bills and history into the new company / group in reports and savings, and may change who can see it.' : '' }))) return;
      }
      $('eb-go').disabled = true;
      const r = b ? await sb.from('ebikes').update(p).eq('id', b.id).select('id') : await sb.from('ebikes').insert({ ...p, status: 'in_stock' }).select('id');
      $('eb-go').disabled = false;
      if (r.error) { toast(err(r.error)); return; }
      if (!r.data || !r.data.length) { toast('You do not have permission for this bike (check “Used for”, region and city).'); return; }
      // JBR app login (own table, needs migration_100)
      const L = { login_name: t('eb-lgn'), username: t('eb-lgu'), password: ($('eb-lgp').value || '') || null };
      const lgChanged = !lg ? (L.login_name || L.username || L.password) : (L.login_name !== (lg.login_name || null) || L.username !== (lg.username || null) || L.password !== (lg.password || null));
      if ($('eb-lgbox').style.display !== 'none' && lgChanged) {
        const lr = await sb.from('ebike_logins').upsert({ bike_id: r.data[0].id, ...L }, { onConflict: 'bike_id' });
        if (lr.error) toast(/ebike_logins|schema cache|does not exist/i.test(lr.error.message || '') ? 'Bike saved. The app login needs migration_100.sql in Supabase first.' : 'Bike saved, but the app login was not: ' + err(lr.error));
      }
      closeModal(); toast(b ? 'Saved' : 'E-bike added to stock'); refresh();
    };
  }
  // v230: delete several bikes permanently (Super Admin) — shows the list first, warns about issued bikes / history
  async function delBikes(bikes, title, intro0) {
    if (!bikes.length) { toast('Nothing selected'); return; }
    const d = E.d;
    const hist = bikes.filter((b) => d.issues.some((i) => i.bike_id === b.id) || d.faults.some((f) => f.bike_id === b.id) || d.bills.some((x) => x.bike_id === b.id));
    const issued = bikes.filter((b) => b.status === 'issued');
    const rows = bikes.slice(0, 300).map((b) => ({ what: `${(coOf(b).code || '')} ${b.reg_no || '—'}`, old: `Engine ${b.engine_no || '—'} · Chassis ${b.chassis_no || '—'} · ${(ST[b.status] || [b.status])[0]}`, now: 'Deleted', kind: 'del' }));
    const warn = (issued.length ? `<b>${issued.length}</b> of them are issued to someone right now. ` : '') + (hist.length ? `<b>${hist.length}</b> have issue history, repairs or bills — these are deleted too. Use Edit → Status “Retired” to keep history.` : '');
    const ok = window.fhReview ? await fhReview({ title, intro: (intro0 ? intro0 + '<br>' : '') + 'This cannot be undone. The activity log keeps a line for each bike.' + (bikes.length > 300 ? ` (first 300 of ${bikes.length} shown)` : ''), rows, warn, ok: `Yes, delete ${bikes.length}` }) : confirm(title);
    if (!ok) return;
    if (hist.length && !confirm(`${hist.length} bike(s) have history (issues, repairs or bills) that will be deleted too.\n\nDelete anyway?`)) return;
    let n = 0, e1 = null;
    for (let k = 0; k < bikes.length; k += 100) {
      const ids = bikes.slice(k, k + 100).map((b) => b.id);
      const r = await sb.from('ebikes').delete().in('id', ids).select('id');
      if (r.error) { e1 = r.error; break; } n += (r.data || []).length;
    }
    E.bsel && E.bsel.clear();
    if (e1) toast(err(e1)); toast(`${n} e-bike(s) deleted`); refresh();
  }
  async function delBike(b) {
    if (!confirm(`Delete e-bike ${b.reg_no || b.chassis_no}? Its issue history, repairs and bills are deleted too. This cannot be undone.\n\nTip: use Edit → Status “Retired” to keep the history.`)) return;
    const { error } = await sb.from('ebikes').delete().eq('id', b.id);
    if (error) { toast(err(error)); return; } toast('Deleted'); refresh();
  }
  function personFields(n, x) {
    x = x || {};
    return `<div class="eb-box" id="eb-p${n}"><h4>${n === 2 ? 'Second courier' : 'Person'}</h4>
      <div class="form-row"><label>Name — type to pick a FieldHub user, or type any name</label><input id="eb-pn${n}" list="eb-ppl" value="${esc(x.name || '')}" autocomplete="off"></div>
      <div class="eb-two"><div class="form-row"><label>Employee ID</label><input id="eb-pe${n}" value="${esc(x.emp || '')}"></div><div class="form-row"><label>Mobile</label><input id="eb-pp${n}" value="${esc(x.phone || '')}"></div></div>
      <input type="hidden" id="eb-pi${n}" value="${esc(x.id || '')}"><div class="eb-sub" id="eb-pl${n}">${x.id ? '✓ FieldHub login — this person will see “My E-Bike”.' : 'No FieldHub login linked (the bike is managed by the office).'}</div></div>`;
  }
  async function issueBike(b, prefill, ed) {   // v218: ed = an issue record → edit it in place (correct mistakes after issuing)
    const [roster0, people] = await Promise.all([loadRoster(), loadPeople()]);
    const d = E.d; const withBike = new Map();
    let roster = roster0;
    if (ed && ed.kind === 'rider' && ed.holder1_id && !roster.some((r) => r.id === ed.holder1_id)) roster = roster.concat([{ id: ed.holder1_id, name: ed.holder1_name || 'Rider', emp: ed.holder1_emp || '', phone: ed.holder1_phone || '', region_id: ed.region_id, city: ed.city }]);
    d.issues.forEach((i) => { if (!i.returned_date && !(ed && i.id === ed.id)) { const rb = d.bikeById.get(i.bike_id) || {}; [i.holder1_id, i.holder2_id].forEach((h) => { if (h) withBike.set(h, rb.reg_no || 'bike'); }); } });
    const defKind = (ed && ed.kind) || (prefill && prefill.kind) || (b.use_for === 'courier' ? 'courier' : 'rider');
    const P1 = ed && ed.kind !== 'rider' && ed.kind !== 'pool' ? { id: ed.holder1_id, name: ed.holder1_name, emp: ed.holder1_emp, phone: ed.holder1_phone } : null;
    const P2 = ed && ed.holder2_name ? { id: ed.holder2_id, name: ed.holder2_name, emp: ed.holder2_emp, phone: ed.holder2_phone } : null;
    openModal(`<h2 style="margin-top:0">${ed ? 'Edit the issue of' : 'Issue'} e-bike ${esc(b.reg_no || '')}</h2>${ed ? '<p class="eb-note" style="margin:0 0 8px">Correct any detail of this issue. Before saving you will see exactly what changes.</p>' : ''}
      <p class="hint" style="margin-top:0">${logo(coOf(b), 22)} ${esc(coOf(b).name || '')} · Engine ${esc(b.engine_no || '—')} · Chassis ${esc(b.chassis_no || '—')}</p>
      ${cityList()}<datalist id="eb-ppl">${people.map((p) => `<option value="${esc(p.name)}">${esc(p.emp || '')}${p.role ? ' · ' + esc(ROLE_LABEL[p.role] || p.role) : ''}</option>`).join('')}</datalist>
      <form id="eb-if">
        <div class="form-row"><label>Give it to</label><div class="eb-seg">
          ${Object.keys(KIND).map((k) => `<label><input type="radio" name="eb-k" value="${k}" ${k === defKind ? 'checked' : ''}> ${KIND[k]}</label>`).join('')}</div></div>
        ${!b.use_for ? `<div class="form-row"><label>Used for * <span class="eb-sub">— left empty when the bike was added; choose it now</span></label><select id="eb-iu" required><option value="">— Choose —</option>${useChoices().map((u) => `<option value="${u}">${esc(USE[u][0])}</option>`).join('')}</select></div>` : ''}
        <div id="eb-kr" class="form-row"><label>Roster rider</label><input type="search" id="eb-rs" placeholder="Type name or employee ID" style="margin-bottom:6px">
          <select id="eb-rr"><option value="">— Select the rider —</option>${roster.slice().sort((a, b2) => a.name.localeCompare(b2.name)).map((r) => `<option value="${r.id}" ${withBike.has(r.id) ? 'disabled' : ''}>${esc(r.name)} (${esc(r.emp || '—')}) · ${esc(regName(r.region_id))}${r.city ? ' · ' + esc(r.city) : ''}${withBike.has(r.id) ? ' — has ' + esc(withBike.get(r.id)) : ''}</option>`).join('')}</select>
          <p class="hint" style="margin:4px 0 0">Riders who already have an e-bike are greyed out. The rider sees the bike under “My E-Bike” with his normal login.</p></div>
        <div id="eb-ko">${personFields(1, P1)}</div>
        <div id="eb-kc"><div class="form-row"><label>How many couriers share this bike?</label><div class="eb-seg"><label><input type="radio" name="eb-n" value="1" ${P2 ? '' : 'checked'}> 1 courier</label><label><input type="radio" name="eb-n" value="2" ${P2 ? 'checked' : ''}> 2 couriers</label></div></div><div id="eb-c2">${personFields(2, P2)}</div></div>
        <div id="eb-kp" class="form-row"><label>Kept / managed by</label><input id="eb-mb" value="${esc(ed && ed.managed_by || '')}" placeholder="e.g. Courier Supervisor, H/O store, Inventory Coordinator"></div>
        ${placeHtml('eb-ip', ed ? ed.region_id : b.region_id, ed ? ed.city || '' : b.city || '')}
        <p class="hint" id="eb-iph" style="margin:-4px 0 8px">For a roster rider the region and city are filled from his roster entry.</p>
        <div class="eb-three"><div class="form-row"><label>Issue date</label><input type="date" id="eb-idt" value="${esc(ed ? String(ed.issued_date || '').slice(0, 10) : today())}" max="${today()}" required></div><div class="form-row"><label>Odometer (km)</label><input type="number" min="0" id="eb-odo" value="${esc(ed && ed.odo_out != null ? ed.odo_out : '')}"></div><div class="form-row"><label>Note</label><input id="eb-in" value="${esc(ed && ed.issue_note || '')}" placeholder="e.g. with charger"></div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn-primary" type="submit" id="eb-igo">${ed ? 'Check & save changes' : 'Issue bike'}</button>${ed && isSuperAdmin() ? '<button class="btn outline" type="button" id="eb-icx" style="color:#b3261e;border-color:#e98b84">Cancel this issue (issued by mistake)…</button>' : ''}</div>
      </form>`);
    const $ = (x) => document.getElementById(x);
    const kind = () => document.querySelector('input[name=eb-k]:checked').value;
    const show = () => {
      const k = kind();
      $('eb-kr').style.display = k === 'rider' ? '' : 'none';
      $('eb-ko').style.display = k === 'outside' || k === 'courier' ? '' : 'none';
      $('eb-kc').style.display = k === 'courier' ? '' : 'none';
      $('eb-c2').style.display = k === 'courier' && document.querySelector('input[name=eb-n]:checked').value === '2' ? '' : 'none';
      $('eb-kp').style.display = k === 'pool' ? '' : 'none';
      const iu = $('eb-iu'); if (iu && !iu.dataset.touched) { const want = k === 'rider' ? 'home_sampling' : k === 'courier' ? 'courier' : ''; iu.value = [...iu.options].some((o) => o.value === want) ? want : ''; }
      document.querySelector('#eb-p1 h4').textContent = k === 'courier' ? 'Courier' : 'Staff member (not on the roster)';
    };
    document.querySelectorAll('input[name=eb-k],input[name=eb-n]').forEach((r) => { r.onchange = show; }); show();
    $('eb-rs').oninput = () => {
      const t = lc($('eb-rs').value);
      [...$('eb-rr').options].forEach((o, i) => { if (i) o.hidden = !!t && !lc(o.textContent).includes(t); });
      const vis = [...$('eb-rr').options].filter((o, i) => i && !o.hidden && !o.disabled); if (vis.length === 1) { $('eb-rr').value = vis[0].value; $('eb-rr').onchange(); }
    };
    const iuSel = $('eb-iu'); if (iuSel) iuSel.addEventListener('change', () => { iuSel.dataset.touched = '1'; if (pl.refill) pl.refill(); });
    const pl = wirePlace('eb-ip', () => b.use_for || (iuSel ? iuSel.value : '') || null, ed ? (ed.eb_region_id || ebOf(b)) : ebOf(b), ed ? ed.city || '' : b.city || '');
    if (ed && ed.kind === 'rider' && ed.holder1_id) $('eb-rr').value = ed.holder1_id;
    const cx = $('eb-icx'); if (cx) cx.onclick = async () => {
      const ok = await fhReview({ title: 'Cancel this issue?', intro: `Use this only if the bike was issued by mistake. The issue record is removed and the bike goes back to <b>In hand (stock)</b>. Bills, repairs and the bike itself are not touched. The history log keeps a line.`,
        rows: [{ what: 'Issue to ' + (holders(ed) || 'the office'), old: 'Issued ' + fd(ed.issued_date), now: 'Removed', kind: 'del' }, { what: 'Bike status', old: (ST[b.status] || [b.status])[0], now: ST.in_stock[0] }], ok: 'Yes, cancel the issue' });
      if (!ok) return;
      const r = await sb.from('ebike_issues').delete().eq('id', ed.id).select('id');
      if (r.error || !(r.data || []).length) { toast(r.error ? err(r.error) : 'Could not remove — no permission'); return; }
      const u = await sb.from('ebikes').update({ status: 'in_stock' }).eq('id', b.id); if (u.error) toast(err(u.error));
      closeModal(); toast('Issue cancelled — the bike is back in stock'); refresh();
    };
    $('eb-rr').onchange = () => { const r = roster.find((x) => x.id === $('eb-rr').value); if (r) pl.set((hsToEb(r.region_id, b.use_for) || {}).id || '', r.city || '', r.region_id); };
    [1, 2].forEach((n) => {
      $('eb-pn' + n).onchange = () => {
        const p = people.find((x) => lc(x.name) === lc($('eb-pn' + n).value));
        $('eb-pi' + n).value = p ? p.id : '';
        if (p) { if (!$('eb-pe' + n).value) $('eb-pe' + n).value = p.emp; if (!$('eb-pp' + n).value) $('eb-pp' + n).value = toLocalPhone ? toLocalPhone(p.phone) : p.phone; }
        $('eb-pl' + n).textContent = p ? (withBike.has(p.id) ? '⚠ This person already has ' + withBike.get(p.id) + '.' : '✓ FieldHub login — this person will see “My E-Bike”.') : 'No FieldHub login linked (the bike is managed by the office).';
      };
    });
    $('eb-if').onsubmit = async (ev) => {
      ev.preventDefault();
      const k = kind(); const t = (x) => ($(x).value || '').trim() || null;
      const iuV = $('eb-iu') ? $('eb-iu').value : null; if ($('eb-iu') && !iuV) { toast('Please choose what the bike is used for'); $('eb-iu').focus(); return; }
      const place = pl.get();
      const rec = { bike_id: b.id, kind: k, region_id: place.region_id !== undefined ? place.region_id : (b.region_id || null), city: place.city, issued_date: $('eb-idt').value, odo_out: $('eb-odo').value === '' ? null : +$('eb-odo').value, issue_note: t('eb-in') };
      if (k === 'rider') {
        const r = roster.find((x) => x.id === $('eb-rr').value); if (!r) { toast('Please select the rider'); return; }
        Object.assign(rec, { holder1_id: r.id, holder1_name: r.name, holder1_emp: r.emp || null, holder1_phone: r.phone || null, region_id: r.region_id || null });
      } else if (k === 'pool') {
        rec.managed_by = t('eb-mb') || 'Office';
      } else {
        const p1 = { id: $('eb-pi1').value || null, name: t('eb-pn1'), emp: t('eb-pe1'), phone: t('eb-pp1') };
        if (!p1.name) { toast('Please type the name'); return; }
        Object.assign(rec, { holder1_id: p1.id, holder1_name: p1.name, holder1_emp: p1.emp, holder1_phone: p1.phone });
        if (k === 'courier' && document.querySelector('input[name=eb-n]:checked').value === '2') {
          const p2 = { id: $('eb-pi2').value || null, name: t('eb-pn2'), emp: t('eb-pe2'), phone: t('eb-pp2') };
          if (!p2.name) { toast('Please type the second courier’s name, or choose “1 courier”'); return; }
          if (p2.id && p2.id === p1.id) { toast('The two couriers must be different people'); return; }
          Object.assign(rec, { holder2_id: p2.id, holder2_name: p2.name, holder2_emp: p2.emp, holder2_phone: p2.phone });
        }
      }
      if (EBR.ok) rec.eb_region_id = place.eb_region_id || null;
      if (ed) {   // v218: edit in place — clear the fields this kind does not use, show the changes, then save
        ['holder1_id', 'holder1_name', 'holder1_emp', 'holder1_phone', 'holder2_id', 'holder2_name', 'holder2_emp', 'holder2_phone', 'managed_by'].forEach((f) => { if (!(f in rec)) rec[f] = null; });
        delete rec.bike_id;
        const LBL = { kind: ['Given to', (v) => KIND[v] || v], holder1_name: 'Person / rider', holder1_emp: 'Employee ID', holder1_phone: 'Mobile', holder2_name: 'Second courier', holder2_emp: 'Second courier ID', holder2_phone: 'Second courier mobile', managed_by: 'Kept / managed by', eb_region_id: ['Region', (v) => ebName(v) || v], region_id: ['Home Sampling region', (v) => regName(v) || v], city: 'City', issued_date: ['Issue date', fd], odo_out: ['Odometer (km)', n0], issue_note: 'Note' };
        const ch = fhDiff(ed, rec, LBL);
        if (!ch.length) { toast('Nothing changed'); return; }
        const loginLost = ed.holder1_id && ed.holder1_id !== rec.holder1_id;
        if (!(await fhReview({ title: 'Check before changing this issue', intro: `Issue of <b>${esc(b.reg_no || b.chassis_no || '')}</b> (issued ${fd(ed.issued_date)}).`, rows: ch, warn: loginLost ? `${esc(ed.holder1_name || 'The old holder')} will no longer see this bike under “My E-Bike”.` : '' }))) return;
        $('eb-igo').disabled = true;
        const up1 = await sb.from('ebike_issues').update(rec).eq('id', ed.id).select('id');
        if (up1.error || !(up1.data || []).length) { $('eb-igo').disabled = false; toast(up1.error ? err(up1.error) : 'Could not save — no permission for this bike'); return; }
        const bp1 = { region_id: rec.region_id || b.region_id || null, city: rec.city || b.city }; if (EBR.ok) bp1.eb_region_id = rec.eb_region_id || b.eb_region_id || null;
        const u1 = await sb.from('ebikes').update(bp1).eq('id', b.id); if (u1.error) toast(err(u1.error));
        closeModal(); toast('Issue corrected'); refresh(); return;
      }
      $('eb-igo').disabled = true;
      if (iuV) { const u0 = await sb.from('ebikes').update({ use_for: iuV }).eq('id', b.id).select('id'); if (u0.error || !(u0.data || []).length) { $('eb-igo').disabled = false; toast(u0.error ? err(u0.error) : 'Could not set “Used for” — no permission'); return; } b.use_for = iuV; }
      const ins = await sb.from('ebike_issues').insert(rec).select('id');
      if (ins.error) { $('eb-igo').disabled = false; toast(err(ins.error)); return; }
      const bp = { status: 'issued', region_id: rec.region_id || b.region_id || null, city: rec.city || b.city };
      if (EBR.ok) bp.eb_region_id = rec.eb_region_id || b.eb_region_id || null;
      const up = await sb.from('ebikes').update(bp).eq('id', b.id);
      $('eb-igo').disabled = false;
      if (up.error) { toast(err(up.error)); }
      closeModal(); toast('E-bike issued to ' + (k === 'pool' ? 'the office' : [rec.holder1_name, rec.holder2_name].filter(Boolean).join(' & '))); refresh();
    };
  }
  function takeBack(b) {
    const i = E.d.openIssue.get(b.id);
    openModal(`<h2 style="margin-top:0">Take back e-bike ${esc(b.reg_no || '')}</h2>
      <p class="hint" style="margin-top:0">From <b>${esc(holders(i) || '—')}</b>${i ? ' · issued ' + fd(i.issued_date) : ''}</p>
      <form id="eb-bf"><div class="eb-three"><div class="form-row"><label>Date</label><input type="date" id="eb-bd" value="${today()}" max="${today()}" required></div><div class="form-row"><label>Odometer (km)</label><input type="number" min="0" id="eb-bo"></div>
        <div class="form-row"><label>Goes to</label><select id="eb-bs"><option value="in_stock">In hand (stock)</option><option value="retired">Retired (not usable)</option></select></div></div>
        <div class="form-row"><label>Reason / note</label><input id="eb-bn" placeholder="e.g. rider resigned, transferred, bike swapped" required></div>
        <button class="btn-primary" type="submit" id="eb-bgo">Take back</button></form>`);
    const $ = (x) => document.getElementById(x);
    $('eb-bf').onsubmit = async (ev) => {
      ev.preventDefault(); $('eb-bgo').disabled = true;
      if (i) { const r = await sb.from('ebike_issues').update({ returned_date: $('eb-bd').value, return_note: $('eb-bn').value.trim(), odo_in: $('eb-bo').value === '' ? null : +$('eb-bo').value, returned_by: state.user.id }).eq('id', i.id); if (r.error) { $('eb-bgo').disabled = false; toast(err(r.error)); return; } }
      const u = await sb.from('ebikes').update({ status: $('eb-bs').value }).eq('id', b.id);
      $('eb-bgo').disabled = false; if (u.error) { toast(err(u.error)); return; }
      closeModal(); toast('E-bike taken back'); refresh();
    };
  }
  async function download(list) {
    try {
      await ensureXLSX();
      const rows0 = list.map((b) => { const i = E.d.openIssue.get(b.id); const f = E.d.openFault.get(b.id); return {
        company: coOf(b).name || '', reg_no: b.reg_no || '', engine_no: b.engine_no || '', chassis_no: b.chassis_no || '', battery_no: b.battery_no || '', model: b.model || '', colour: b.color || '',
        used_for: (USE[b.use_for] || [b.use_for])[0], status: (ST[b.status] || [b.status])[0], issued_to: holders(i), issue_type: i ? KIND[i.kind] : '', emp: i ? [i.holder1_emp, i.holder2_emp].filter(Boolean).join(' & ') : '',
        mobile: i ? [i.holder1_phone, i.holder2_phone].filter(Boolean).join(' & ') : '', issued_on: i ? i.issued_date : '', region: placeName(b), hs_region: regName(b.region_id), city: b.city || '', received_on: b.received_date || '',
        purchase_cost: b.purchase_cost ?? '', monthly_rent: b.monthly_rent ?? '', open_fault: f ? f.fault + ' (' + FST[f.status][0] + ')' : '', remark: b.remark || '', __extra: b.extra || {} }; });
      const rows = FX() ? FX().json('ebikes', rows0) : rows0;
      const wb = XLSX.utils.book_new(); const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Company: 'No e-bikes' }]);
      ws['!cols'] = Object.keys(rows[0] || {}).map(() => ({ wch: 16 }));
      XLSX.utils.book_append_sheet(wb, ws, 'E-bikes'); XLSX.writeFile(wb, 'e-bikes-' + today() + '.xlsx');
    } catch (e) { toast('Could not make the file: ' + (e.message || e)); }
  }
  function upload() {
    const d = E.d;
    openModal(`<h2 style="margin-top:0">Upload e-bikes (Excel / CSV)</h2>
      <p class="hint" style="margin-top:0">Adds new bikes to stock. <b>Must be filled:</b> Company (JBR / ZYP or the full name), Reg no (like LEA-1234), Engine no, Chassis no, Model — a row with any of these empty is not added. <b>Optional</b> (an empty cell stays empty): Battery no, Colour, Used for (Home Sampling / Courier / Other — or leave it empty and choose it when the bike is issued), Region, City, Received at CL on, Remark. The file itself is not saved anywhere.</p>
      <div class="eb-acts"><button class="btn outline small" type="button" id="eb-tpl">⬇ Download the template</button></div>
      <input type="file" id="eb-file" accept=".xlsx,.xls,.csv"><div id="eb-prev" style="margin-top:10px"></div>`);
    const $ = (x) => document.getElementById(x);
    $('eb-tpl').onclick = async () => {
      try { await ensureXLSX(); const wb = XLSX.utils.book_new(); const r0 = (regAll()[0] || {}).name || 'Lahore Center';
        const ws = XLSX.utils.aoa_to_sheet(FX().table('ebikes', [{ company: 'JBR', reg_no: 'LEA-1001', engine_no: 'MTR00123', chassis_no: 'CHS00987', battery_no: 'BT-5501', model: 'E-Swap 60V', colour: 'Blue', used_for: 'Home Sampling', region: r0, city: 'Lahore', received_on: today() },
          { company: 'ZYP', reg_no: 'LEB-2002', engine_no: 'ZM-4455', chassis_no: 'ZC-7788', model: 'ZYP Cargo', colour: 'Red', used_for: 'Courier', region: r0, city: 'Lahore', received_on: today() }], { template: true }));
        ws['!cols'] = FX().cols('ebikes').map(() => ({ wch: 14 })); XLSX.utils.book_append_sheet(wb, ws, 'E-bikes');
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Companies'], ...d.companies.map((c) => [c.code + ' = ' + c.name]), [''], ['Region names'], ...(EBR.list.length ? EBR.list.map((g) => [g.name]) : regAll().map((g) => [g.name]))]), 'Names you can use');
        XLSX.writeFile(wb, 'e-bike-upload-template.xlsx'); } catch (e) { toast(String(e.message || e)); }
    };
    $('eb-file').onchange = async () => {
      const f = $('eb-file').files[0]; if (!f) return;
      let raw; try { await ensureXLSX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true }); raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }); if (FX()) raw = FX().remap('ebikes', raw); } catch (e) { toast('Could not read the file'); return; }
      const g = (r, ...names) => { const keys = Object.keys(r); for (const n of names) { const k = keys.find((x) => lc(x).replace(/[^a-z]/g, '') === n); if (k != null && String(r[k]).trim() !== '') return String(r[k]).trim(); } return ''; };
      const dt = (v) => { if (!v) return null; if (v instanceof Date) return new Date(v.getTime() - v.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); const s = String(v).trim(); const m = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null; };
      const have = { reg: new Set(d.bikes.map((b) => lc(b.reg_no)).filter(Boolean)), eng: new Set(d.bikes.map((b) => lc(b.engine_no)).filter(Boolean)), chs: new Set(d.bikes.map((b) => lc(b.chassis_no)).filter(Boolean)) };
      const ok = [], bad = [];
      raw.forEach((r, ix) => {
        const line = ix + 2; const co = g(r, 'company'); const c = d.companies.find((x) => lc(x.code) === lc(co) || lc(x.name) === lc(co) || (co && lc(x.name).startsWith(lc(co))));
        const reg0 = g(r, 'regno', 'registrationno', 'registration', 'reg'); const eng = g(r, 'engineno', 'engine', 'motorno'); const chs = g(r, 'chassisno', 'chassis', 'chesisno');
        if (!reg0 && !eng && !chs) return;
        const why = [];
        const regF = reg0 && typeof fhBikeFmt === 'function' ? fhBikeFmt(reg0) : ''; const reg = regF || reg0;
        if (reg0 && !regF && !isSuperAdmin()) why.push('reg no “' + reg0 + '” is not like LEA-1234');
        const mdl = g(r, 'model');
        if (!co) why.push('company missing'); else if (!c) why.push('company “' + co + '” not found'); if (!reg0) why.push('reg no missing'); if (!eng) why.push('engine no missing'); if (!chs) why.push('chassis no missing'); if (!mdl) why.push('model missing');
        if (reg && have.reg.has(lc(reg))) why.push('reg no already in list'); if (eng && have.eng.has(lc(eng))) why.push('engine no already in list'); if (chs && have.chs.has(lc(chs))) why.push('chassis no already in list');
        const useRaw = lc(g(r, 'usedfor', 'use')); const use = !useRaw ? null : /cour/.test(useRaw) ? 'courier' : /oth/.test(useRaw) ? 'other' : /home|sampl|rider|hs/.test(useRaw) ? 'home_sampling' : '?';   // v230: empty stays empty
        if (use === '?') why.push('used for “' + g(r, 'usedfor', 'use') + '” not known (Home Sampling / Courier / Other or empty)');
        else if (use && !useChoices().includes(use)) why.push('you cannot add ' + USE[use][0] + ' bikes');
        const rgN = g(r, 'region'); const er = rgN && EBR.ok ? EBR.list.find((x) => lc(x.name) === lc(rgN) && usesOk(x, use)) : null; const rg = rgN && !er ? regAll().find((x) => lc(x.name) === lc(rgN)) : null; if (rgN && !rg && !er) why.push('region “' + rgN + '” not found');
        if (why.length) { bad.push(`Row ${line}: ${why.join(', ')}`); return; }
        if (reg) have.reg.add(lc(reg)); have.eng.add(lc(eng)); have.chs.add(lc(chs));
        const num = (v) => (v === '' ? null : +String(v).replace(/[, ]/g, '') || 0);
        ok.push({ ...(FX() && (raw.present || []).length ? { extra: FX().merge(null, r.__extra, raw.present) } : {}), company_id: c.id, reg_no: reg || null, engine_no: eng, chassis_no: chs, battery_no: g(r, 'batteryno', 'battery') || null, model: mdl, color: g(r, 'colour', 'color') || null, use_for: use, region_id: rg ? rg.id : null, ...(EBR.ok ? { eb_region_id: er ? er.id : (rg ? ((hsToEb(rg.id, use) || {}).id || null) : null) } : {}), city: g(r, 'city') || null, received_date: dt(g(r, 'receivedatclon', 'receivedon', 'received', 'receiveddate')), remark: g(r, 'remark', 'remarks') || null, status: 'in_stock' });
      });
      $('eb-prev').innerHTML = `<p><span class="eb-good">${ok.length} ready to add</span>${bad.length ? ` · <span class="eb-bad">${bad.length} with problems</span>` : ''}</p>
        ${bad.length ? `<div class="eb-box" style="max-height:160px;overflow:auto;font-size:12.5px">${bad.slice(0, 200).map(esc).join('<br>')}</div>` : ''}
        ${ok.length ? `<button class="btn-primary" type="button" id="eb-upgo">Add ${ok.length} e-bikes to stock</button>` : ''}`;
      const go = $('eb-upgo'); if (go) go.onclick = async () => {
        go.disabled = true; let n = 0; const fails = [];
        // v230: remember which upload added the bikes, so the last upload can be deleted (migration_112; without it the bikes are still added)
        const tag = { upload_batch: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())), upload_file: f.name.slice(0, 120), uploaded_at: new Date().toISOString() };
        let useTag = true;
        for (let k = 0; k < ok.length; k += 200) {
          const part = ok.slice(k, k + 200);
          let { error } = await sb.from('ebikes').insert(useTag ? part.map((x) => ({ ...x, ...tag })) : part);
          if (error && useTag && /upload_batch|upload_file|uploaded_at|schema cache|column/i.test(error.message || '')) { useTag = false; ({ error } = await sb.from('ebikes').insert(part)); }
          if (error && /use_for|null value/i.test(error.message || '')) error = { message: 'Empty “Used for” needs migration_112.sql in Supabase first. ' + (error.message || '') };
          if (error) fails.push(err(error)); else n += part.length;
        }
        closeModal(); toast(`${n} e-bikes added`); if (fails.length) alert('Some were not saved:\n' + fails.join('\n')); refresh();
      };
    };
  }

  // ---------------------------------------------------------------- FAULTS / REPAIRS
  function faultForm(b, fromHolder) {
    openModal(`<h2 style="margin-top:0">${fromHolder ? 'Report a problem with my e-bike' : 'Record a fault'}</h2>
      <p class="hint" style="margin-top:0">${logo(coOf(b), 22)} ${esc(b.reg_no || '')} · Chassis ${esc(b.chassis_no || '—')}</p>
      <form id="eb-ff"><div class="form-row"><label>What is the problem?</label><select id="eb-ft">${FAULTS.map((x) => `<option>${x}</option>`).join('')}</select></div>
        <div class="form-row"><label>Details</label><textarea id="eb-fdt" rows="3" placeholder="When did it start, what happens…"></textarea></div>
        ${fromHolder ? '' : `<div class="form-row"><label>Next step</label><div class="eb-seg"><label><input type="radio" name="eb-fs" value="reported" checked> Just record it</label><label><input type="radio" name="eb-fs" value="at_ho"> Taken to H/O for repair</label><label><input type="radio" name="eb-fs" value="at_factory"> Sent to factory</label></div></div>`}
        <button class="btn-primary" type="submit" id="eb-fgo">${fromHolder ? 'Send report' : 'Save'}</button></form>`);
    const $ = (x) => document.getElementById(x);
    $('eb-ff').onsubmit = async (ev) => {
      ev.preventDefault();
      const st = fromHolder ? 'reported' : document.querySelector('input[name=eb-fs]:checked').value;
      $('eb-fgo').disabled = true;
      const { error } = await sb.from('ebike_faults').insert({ bike_id: b.id, fault: $('eb-ft').value, detail: $('eb-fdt').value.trim() || null, status: 'reported', reported_by_name: state.profile.full_name || null });
      if (error) { $('eb-fgo').disabled = false; toast(err(error)); return; }
      if (st !== 'reported') { await load(true); const f = E.d.openFault.get(b.id); if (f) await moveFault(f, st, {}); }
      closeModal(); toast(fromHolder ? 'Thank you — the e-bike team has been told' : 'Fault recorded'); refresh();
    };
  }
  // change a repair's status and keep the bike in step
  async function moveFault(f, st, extra) {
    const b = E.d.bikeById.get(f.bike_id) || {};
    const p = { status: st, updated_at: new Date().toISOString(), ...extra };
    if ((st === 'at_ho' || st === 'at_factory') && !f.sent_date) p.sent_date = today();
    const r = await sb.from('ebike_faults').update(p).eq('id', f.id);
    if (r.error) { toast(err(r.error)); return false; }
    if (st === 'at_ho' || st === 'at_factory') {
      const i = E.d.openIssue.get(f.bike_id);
      if (i) await sb.from('ebike_issues').update({ returned_date: today(), return_note: 'Taken back for repair (' + f.fault + ')', returned_by: state.user.id }).eq('id', i.id);
      if (b.status !== 'in_repair') await sb.from('ebikes').update({ status: 'in_repair' }).eq('id', f.bike_id);
    } else if (st === 'irreparable') {
      await sb.from('ebikes').update({ status: 'retired' }).eq('id', f.bike_id);
    } else if (st === 'cancelled' && b.status === 'in_repair') {
      await sb.from('ebikes').update({ status: 'in_stock' }).eq('id', f.bike_id);
    }
    return true;
  }
  function pageFaults() {
    const d = E.d; const main = document.getElementById('main-content');
    const top = document.getElementById('topbar-actions');
    top.innerHTML = anyWrite() ? '<button class="btn" type="button" id="eb-nf">+ Record a fault</button>' : '';
    const nf = document.getElementById('eb-nf'); if (nf) nf.onclick = pickBikeForFault;
    const open = ['reported', 'at_ho', 'at_factory'];
    const base = d.faults.filter((f) => { const b = d.bikeById.get(f.bike_id); return b && bikeMatch(b, { ...E.f, st: '' }); });
    const tabs = { open: base.filter((f) => open.includes(f.status)), reported: base.filter((f) => f.status === 'reported'), at_ho: base.filter((f) => f.status === 'at_ho'), at_factory: base.filter((f) => f.status === 'at_factory'), done: base.filter((f) => !open.includes(f.status)), all: base };
    const list = (tabs[E.ftab] || tabs.open).slice().reverse();
    const cost = base.reduce((a, f) => a + (+f.cost || 0), 0);
    main.innerHTML = `
      <div class="eb-note">Flow: <b>Reported</b> → <b>At H/O</b> or <b>Sent to factory</b> (the bike is taken back from the rider and shows “In repair”) → <b>Repaired</b> (back to stock, or straight back to the same person) or <b>Could not be repaired</b> (bike retired). Every step is logged.</div>
      <div class="eb-tabs">${[['open', 'Open'], ['reported', 'Reported'], ['at_ho', 'At H/O'], ['at_factory', 'At factory'], ['done', 'Closed'], ['all', 'All']].map(([k, t]) => `<button type="button" data-t="${k}" class="${E.ftab === k ? 'on' : ''}">${t}<b>${tabs[k].length}</b></button>`).join('')}</div>
      ${filterBar(d, { search: true, extra: `<span class="eb-sub" style="margin-left:auto">Repair cost so far: <b>${rs(cost)}</b></span>` })}
      <div class="eb-tw"><table class="eb-t"><thead><tr><th>Bike</th><th>Fault</th><th>Reported</th><th>Status</th><th class="n">Days</th><th>Sent</th><th>Back</th><th class="n">Cost</th><th>Outcome</th><th></th></tr></thead>
      <tbody>${list.map((f) => {
        const b = d.bikeById.get(f.bike_id) || {}; const w = canWrite(b); const days = Math.round(((f.returned_date ? new Date(f.returned_date) : new Date()) - new Date(f.reported_date)) / 864e5);
        const acts = [];
        if (w && f.status === 'reported') acts.push(`<button class="btn small" type="button" data-f="at_ho" data-id="${f.id}">→ H/O</button>`, `<button class="btn small" type="button" data-f="at_factory" data-id="${f.id}">→ Factory</button>`);
        if (w && f.status === 'at_ho') acts.push(`<button class="btn small outline" type="button" data-f="at_factory" data-id="${f.id}">→ Factory</button>`);
        if (w && open.includes(f.status)) acts.push(`<button class="btn small success" type="button" data-f="repaired" data-id="${f.id}">✓ Repaired</button>`, `<button class="btn small outline" type="button" data-f="irreparable" data-id="${f.id}">✕ Not repairable</button>`, `<button class="btn small outline" type="button" data-f="cancelled" data-id="${f.id}" title="Reported by mistake">Cancel</button>`);
        acts.push(`<button class="btn small outline" type="button" data-lg="${f.bike_id}" title="History">🕘</button>`);
        return `<tr><td>${logo(coOf(b), 22)} <b>${esc(b.reg_no || b.chassis_no || '—')}</b><div class="eb-sub">${esc((USE[b.use_for] || [''])[0])} · ${esc(b.city || regName(b.region_id) || '')}</div></td>
          <td class="w"><b>${esc(f.fault)}</b>${f.detail ? `<div class="eb-sub">${esc(f.detail)}</div>` : ''}</td><td>${fd(f.reported_date)}<div class="eb-sub">${esc(f.reported_by_name || '')}</div></td>
          <td>${chip(FST, f.status)}</td><td class="n ${open.includes(f.status) && days > 7 ? 'eb-warn' : ''}">${days}</td><td>${fd(f.sent_date)}</td><td>${fd(f.returned_date)}</td><td class="n">${f.cost != null ? n0(f.cost) : '—'}</td><td class="w">${esc(f.outcome || '')}${f.back_to ? `<div class="eb-sub">→ ${f.back_to === 'holder' ? 'back to the same person' : 'stock'}</div>` : ''}</td><td class="acts">${acts.join('')}</td></tr>`;
      }).join('') || '<tr><td colspan="10" class="hint" style="padding:18px">Nothing here.</td></tr>'}</tbody></table></div>`;
    wireBar(() => pageFaults());
    main.querySelectorAll('.eb-tabs button').forEach((x) => { x.onclick = () => { E.ftab = x.dataset.t; pageFaults(); }; });
    main.querySelectorAll('[data-lg]').forEach((x) => { x.onclick = () => openLog(x.dataset.lg); });
    main.querySelectorAll('[data-f]').forEach((x) => { x.onclick = () => faultStep(d.faults.find((f) => f.id === x.dataset.id), x.dataset.f); });
  }
  function pickBikeForFault() {
    const d = E.d; const bikes = d.bikes.filter((b) => b.status !== 'retired' && canWrite(b) && !d.openFault.get(b.id));
    openModal(`<h2 style="margin-top:0">Record a fault — which bike?</h2><div class="form-row"><input type="search" id="eb-pbq" placeholder="Type reg no, chassis or holder"></div>
      <div class="form-row"><select id="eb-pb" size="8" style="height:auto">${bikes.map((b) => { const i = d.openIssue.get(b.id); return `<option value="${b.id}">${esc(b.reg_no || '—')} · ${esc(b.chassis_no || '')} · ${esc(coOf(b).code || '')}${i ? ' · ' + esc(holders(i)) : ''}</option>`; }).join('')}</select></div>
      <button class="btn-primary" type="button" id="eb-pbgo">Next</button>`);
    const $ = (x) => document.getElementById(x);
    $('eb-pbq').oninput = () => { const t = lc($('eb-pbq').value); [...$('eb-pb').options].forEach((o) => { o.hidden = !!t && !lc(o.textContent).includes(t); }); };
    $('eb-pbgo').onclick = () => { const b = d.bikeById.get($('eb-pb').value); if (!b) { toast('Please choose a bike'); return; } faultForm(b, false); };
  }
  function faultStep(f, st) {
    if (!f) return;
    const b = E.d.bikeById.get(f.bike_id) || {};
    const lastIssue = E.d.issues.filter((i) => i.bike_id === f.bike_id && i.returned_date).slice(-1)[0];
    const title = { at_ho: 'Taken to H/O for repair', at_factory: 'Sent to the factory', repaired: 'Repaired', irreparable: 'Could not be repaired', cancelled: 'Cancel this fault' }[st];
    openModal(`<h2 style="margin-top:0">${title}</h2><p class="hint" style="margin-top:0">${esc(b.reg_no || '')} · ${esc(f.fault)}</p>
      <form id="eb-sf">
        <div class="eb-two"><div class="form-row"><label>Date</label><input type="date" id="eb-sd" value="${today()}" max="${today()}"></div>
          ${st === 'repaired' || st === 'irreparable' ? `<div class="form-row"><label>Repair cost (Rs)</label><input type="number" min="0" id="eb-sc" value="${esc(f.cost ?? '')}"></div>` : '<div></div>'}</div>
        ${st === 'repaired' ? `<div class="form-row"><label>After repair the bike goes</label><div class="eb-seg"><label><input type="radio" name="eb-bt" value="stock" checked> To stock (in hand)</label>${lastIssue ? `<label><input type="radio" name="eb-bt" value="holder"> Back to ${esc(holders(lastIssue))}</label>` : ''}</div></div>` : ''}
        <div class="form-row"><label>${st === 'cancelled' ? 'Why?' : 'Note / what was done'}</label><input id="eb-so" value="${esc(f.outcome || '')}" ${st === 'cancelled' ? 'required' : ''}></div>
        ${st === 'at_ho' || st === 'at_factory' ? `<p class="hint">${E.d.openIssue.get(f.bike_id) ? 'The bike will be taken back from <b>' + esc(holders(E.d.openIssue.get(f.bike_id))) + '</b> and shown as “In repair”.' : 'The bike will be shown as “In repair”.'}</p>` : ''}
        ${st === 'irreparable' ? '<p class="hint">The bike will be marked <b>Retired</b>. You can change this later from Edit.</p>' : ''}
        <button class="btn-primary" type="submit" id="eb-sgo">Save</button></form>`);
    const $ = (x) => document.getElementById(x);
    $('eb-sf').onsubmit = async (ev) => {
      ev.preventDefault(); $('eb-sgo').disabled = true;
      const extra = { outcome: $('eb-so').value.trim() || null };
      if (st === 'at_ho' || st === 'at_factory') extra.sent_date = $('eb-sd').value;
      if (st === 'repaired' || st === 'irreparable') { extra.returned_date = $('eb-sd').value; extra.cost = $('eb-sc').value === '' ? null : +$('eb-sc').value; }
      let back = null; if (st === 'repaired') { back = document.querySelector('input[name=eb-bt]:checked').value; extra.back_to = back; }
      const ok = await moveFault(f, st, extra);
      if (ok && st === 'repaired') {
        if (back === 'holder' && lastIssue) {
          const n = { bike_id: f.bike_id, kind: lastIssue.kind, region_id: lastIssue.region_id, city: lastIssue.city, issued_date: $('eb-sd').value, issue_note: 'Back after repair' };
          ['holder1_id', 'holder1_name', 'holder1_emp', 'holder1_phone', 'holder2_id', 'holder2_name', 'holder2_emp', 'holder2_phone', 'managed_by'].forEach((k) => { n[k] = lastIssue[k]; });
          const r = await sb.from('ebike_issues').insert(n); if (r.error) toast(err(r.error));
          await sb.from('ebikes').update({ status: r.error ? 'in_stock' : 'issued' }).eq('id', f.bike_id);
        } else await sb.from('ebikes').update({ status: 'in_stock' }).eq('id', f.bike_id);
      }
      $('eb-sgo').disabled = false;
      if (ok) { closeModal(); toast('Saved'); refresh(); }
    };
  }

  // ---------------------------------------------------------------- BILLING
  function pageBills() {
    const main = document.getElementById('main-content');
    main.innerHTML = `<div class="eb-tabs">${[['entry', 'Monthly bills'], ['report', 'Billing report'], ['exp', 'Other expenses'], ['sched', 'Charges schedule']].map(([k, t]) => `<button type="button" data-t="${k}" class="${E.btab === k ? 'on' : ''}">${t}</button>`).join('')}</div><div id="eb-bb"></div>`;
    main.querySelectorAll('.eb-tabs button').forEach((x) => { x.onclick = () => { E.btab = x.dataset.t; pageBills(); }; });
    if (E.btab === 'report') billReport(); else if (E.btab === 'exp') expenses(); else if (E.btab === 'sched') chargesPage(); else billEntry();
  }

  // ---------------------------------------------------------------- v206: company charges schedule (ebike_settings key 'charges')
  //   { companyId: [ { from: 'YYYY-MM', rent, free_km, bands: [ { from: 3001, to: 4000 | null, rate } ] } ] }
  //   The version whose "from" month is the latest one up to the bill's month is used.
  const charges = () => (E.d && E.d.set && E.d.set.charges) || {};
  function schedFor(coId, ym) {
    const v = (charges()[coId] || []).filter((x) => x && x.from && x.from <= ym).sort((a, b) => a.from.localeCompare(b.from));
    return v[v.length - 1] || null;
  }
  // KM over the free limit and its charge, band by band
  function overCalc(sc, km) {
    km = +km || 0; if (!sc) return { over: 0, cost: 0 };
    const free = sc.free_km == null || sc.free_km === '' ? 3000 : +sc.free_km, over = Math.max(0, km - free);
    let cost = 0;
    const bands = (sc.bands || []).filter((b) => b && b.rate !== '' && b.rate != null).map((b) => ({ from: +b.from || free + 1, to: b.to === '' || b.to == null ? Infinity : +b.to, rate: +b.rate || 0 })).sort((a, b) => a.from - b.from);
    if (!bands.length) return { over, cost: 0 };
    bands.forEach((b) => { const lo = Math.max(b.from - 1, free), hi = Math.min(b.to, km); if (hi > lo) cost += (hi - lo) * b.rate; });
    return { over, cost: Math.round(cost) };
  }
  const schedText = (sc) => !sc ? 'No schedule' : `Rent Rs ${n0(sc.rent)} · first ${n0(sc.free_km == null || sc.free_km === '' ? 3000 : sc.free_km)} KM included${(sc.bands || []).length ? ' · then ' + sc.bands.map((b) => `${n0(b.from)}–${b.to === '' || b.to == null ? 'up' : n0(b.to)} KM: Rs ${n2(b.rate)}/KM`).join(', ') : ''}`;
  function chargesPage() {
    const d = E.d; const box = document.getElementById('eb-bb'); const top = document.getElementById('topbar-actions'); top.innerHTML = '';
    const can = full(), C = charges();
    box.innerHTML = `<div class="eb-note">The <b>schedule of charges</b> of each company: the monthly rent of one bike, how many KM a month are included, and the Rs per KM above that (in bands, if the rate changes). Monthly bills use it to work out the <b>over-mileage charge</b> automatically. When a company changes its rates, add a new version from that month — older bills keep the old rates.${can ? '' : ' Only the Super Admin or the Inventory Coordinator can change it.'}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:12px">${d.companies.map((c) => { const vs = (C[c.id] || []).slice().sort((a, b) => b.from.localeCompare(a.from)), cur = schedFor(c.id, thisYm());
        return `<div class="eb-card"><h3 style="display:flex;align-items:center;gap:8px">${logo(c, 24)} ${esc(c.name)}${can ? `<span style="flex:1"></span><button class="btn small" type="button" data-sc="${c.id}">+ New rates</button>` : ''}</h3>
          ${cur ? `<p style="margin:4px 0 8px"><b>Now:</b> ${esc(schedText(cur))}</p>` : '<p class="hint">No schedule yet — over-mileage is not worked out for this company.</p>'}
          ${vs.length ? `<table class="eb-t"><thead><tr><th>From</th><th class="n">Rent</th><th class="n">Free KM</th><th>Above that</th>${can ? '<th></th>' : ''}</tr></thead><tbody>${vs.map((v, i) => `<tr><td>${ymLabel(v.from)}</td><td class="n">${n0(v.rent)}</td><td class="n">${n0(v.free_km == null || v.free_km === '' ? 3000 : v.free_km)}</td><td class="w">${(v.bands || []).map((b) => `${n0(b.from)}–${b.to === '' || b.to == null ? 'up' : n0(b.to)}: Rs ${n2(b.rate)}`).join('<br>') || '—'}</td>${can ? `<td style="white-space:nowrap"><button class="btn small outline" type="button" data-se="${c.id}|${v.from}" title="Change this version">✎</button> <button class="btn small outline" type="button" data-sd="${c.id}|${v.from}" title="Delete this version">✕</button></td>` : ''}</tr>`).join('')}</tbody></table>` : ''}
          <p class="hint" style="margin:8px 0 0">Example with these rates: 3,500 KM → over-mileage ${cur ? 'Rs ' + n0(overCalc(cur, 3500).cost) : '—'} · 4,500 KM → ${cur ? 'Rs ' + n0(overCalc(cur, 4500).cost) : '—'}</p></div>`; }).join('') || '<p class="hint">No companies.</p>'}</div>`;
    const save = async (next) => { const { error } = await sb.from('ebike_settings').upsert({ key: 'charges', value: next, updated_at: new Date().toISOString() }); if (error) { toast(err(error)); return false; } await load(true); toast('Schedule saved'); return true; };
    box.querySelectorAll('[data-sc]').forEach((x) => { x.onclick = () => schedForm(x.dataset.sc, null, save); });
    box.querySelectorAll('[data-se]').forEach((x) => { x.onclick = () => { const [co, f] = x.dataset.se.split('|'); schedForm(co, (charges()[co] || []).find((v) => v.from === f), save); }; });
    box.querySelectorAll('[data-sd]').forEach((x) => { x.onclick = async () => { const [co, f] = x.dataset.sd.split('|'); if (!confirm(`Delete the rates from ${ymLabel(f)}? Bills already saved keep their amounts.`)) return; const next = JSON.parse(JSON.stringify(charges())); next[co] = (next[co] || []).filter((v) => v.from !== f); if (await save(next)) chargesPage(); }; });
  }
  function schedForm(coId, v, save) {
    const c = E.d.coById.get(coId) || {}; const prev = schedFor(coId, thisYm());
    const base = v || { from: thisYm(), rent: prev ? prev.rent : '', free_km: prev ? prev.free_km : 3000, bands: prev ? JSON.parse(JSON.stringify(prev.bands || [])) : [{ from: 3001, to: '', rate: '' }] };
    openModal(`<h2 style="margin-top:0">${esc(c.name || 'Company')} — ${v ? 'change rates' : 'new rates'}</h2><form id="eb-scf">
      <div class="two-col"><div class="form-row"><label>Rates apply from (month)</label><input type="month" id="sc-from" required value="${esc(base.from)}" ${v ? 'disabled' : ''}></div>
        <div class="form-row"><label>Monthly rent of one bike (Rs)</label><input type="number" min="0" step="any" id="sc-rent" required value="${esc(base.rent ?? '')}"></div></div>
      <div class="form-row"><label>KM included each month (no extra charge up to this)</label><input type="number" min="0" step="1" id="sc-free" required value="${esc(base.free_km ?? 3000)}"></div>
      <label style="font-weight:600;font-size:13px">Rs per KM above that (add a band when the rate changes with distance; leave "to" empty for "and above")</label>
      <table class="eb-t" style="margin-top:6px"><thead><tr><th>From KM</th><th>To KM</th><th>Rs per KM</th><th></th></tr></thead><tbody id="sc-b"></tbody></table>
      <button class="btn small outline" type="button" id="sc-add" style="margin-top:6px">+ Add band</button>
      <div class="eb-box" id="sc-prev" style="margin-top:10px;font-size:13px"></div>
      <button class="btn-primary" type="submit" style="margin-top:12px">Save rates</button></form>`);
    const $ = (id) => document.getElementById(id);
    let bands = (base.bands || []).map((b) => ({ ...b }));
    const read = () => { bands = [...$('sc-b').querySelectorAll('tr')].map((tr) => ({ from: tr.querySelector('[data-f]').value, to: tr.querySelector('[data-t]').value, rate: tr.querySelector('[data-r]').value })); };
    const prevw = () => { read(); const sc = { rent: +$('sc-rent').value || 0, free_km: $('sc-free').value === '' ? 3000 : +$('sc-free').value, bands: bands.filter((b) => b.rate !== '') };
      $('sc-prev').innerHTML = [2500, 3500, 4500, 6000].map((k) => { const o = overCalc(sc, k); return `${n0(k)} KM → rent ${n0(sc.rent)} + over-mileage ${n0(o.cost)} = <b>Rs ${n0(sc.rent + o.cost)}</b>`; }).join('<br>'); };
    const draw = () => { $('sc-b').innerHTML = bands.map((b, i) => `<tr><td><input type="number" min="0" step="1" data-f value="${esc(b.from ?? '')}" style="width:110px"></td><td><input type="number" min="0" step="1" data-t value="${esc(b.to ?? '')}" placeholder="and above" style="width:110px"></td><td><input type="number" min="0" step="any" data-r value="${esc(b.rate ?? '')}" style="width:110px"></td><td><button class="btn small outline" type="button" data-x="${i}" title="Remove this band">✕</button></td></tr>`).join('');
      $('sc-b').querySelectorAll('[data-x]').forEach((x) => { x.onclick = () => { read(); bands.splice(+x.dataset.x, 1); draw(); }; });
      $('sc-b').querySelectorAll('input').forEach((x) => { x.oninput = prevw; }); prevw(); };
    $('sc-add').onclick = () => { read(); const last = bands[bands.length - 1]; bands.push({ from: last && last.to ? +last.to + 1 : (+$('sc-free').value || 3000) + 1, to: '', rate: '' }); draw(); };
    $('sc-rent').oninput = prevw; $('sc-free').oninput = prevw; draw();
    $('eb-scf').onsubmit = async (e) => {
      e.preventDefault(); read();
      const from = v ? v.from : $('sc-from').value; if (!from) return;
      const nv = { from, rent: +$('sc-rent').value || 0, free_km: $('sc-free').value === '' ? 3000 : +$('sc-free').value, bands: bands.filter((b) => b.rate !== '').map((b) => ({ from: +b.from || 0, to: b.to === '' ? null : +b.to, rate: +b.rate || 0 })) };
      const next = JSON.parse(JSON.stringify(charges())); next[coId] = (next[coId] || []).filter((x) => x.from !== from).concat([nv]);
      if (!v && (charges()[coId] || []).some((x) => x.from === from) && !confirm(`There are already rates from ${ymLabel(from)}. Replace them?`)) return;
      if (await save(next)) { closeModal(); chargesPage(); }
    };
  }
  function billEntry() {
    const d = E.d; const box = document.getElementById('eb-bb');
    document.getElementById('topbar-actions').innerHTML = '';
    const ym = E.bym; const md = ym + '-01';
    const byBike = new Map(d.bills.filter((b) => String(b.month).slice(0, 7) === ym).map((b) => [b.bike_id, b]));
    const list = d.bikes.filter((b) => bikeMatch(b, { ...E.f, st: '' }) && (b.status !== 'retired' || byBike.has(b.id))).sort((a, b) => String(a.reg_no || '~').localeCompare(String(b.reg_no || '~')));
    // v206: a bill = monthly rent + over-mileage (KM above the free limit × the company's rates) + repair; "amount" = the total
    const parts = (x) => { const has = x.rent != null || x.over_km_cost != null || x.repair_cost != null; return { rent: has ? +x.rent || 0 : +x.amount || 0, over: +x.over_km_cost || 0, rep: +x.repair_cost || 0 }; };
    const tot = list.reduce((a, b) => { const x = byBike.get(b.id); if (!x) return a; const p = parts(x); return { amt: a.amt + (+x.amount || 0), km: a.km + (+x.km || 0), n: a.n + 1, paid: a.paid + (x.paid ? +x.amount || 0 : 0), rent: a.rent + p.rent, over: a.over + p.over, rep: a.rep + p.rep }; }, { amt: 0, km: 0, n: 0, paid: 0, rent: 0, over: 0, rep: 0 });
    const ww = list.some(canWrite);
    const noSched = d.companies.filter((c) => list.some((b) => b.company_id === c.id) && !schedFor(c.id, ym));
    box.innerHTML = `
      ${filterBar(d, { search: true, extra: `<input type="month" id="eb-bm" value="${ym}" max="${thisYm()}">` })}
      <div class="eb-kpis"><div class="eb-k hero"><small>${ymLabel(ym)} — total bill</small><b>${rs(tot.amt)}</b><em>${tot.n} of ${list.length} bikes billed</em></div>
        <div class="eb-k"><small>KM used</small><b>${n0(tot.km)}</b><em>Rs ${n2(tot.km ? tot.amt / tot.km : 0)} per km</em></div>
        <div class="eb-k"><small>Rent · over-mileage · repair</small><b style="font-size:15px">${n0(tot.rent)} · ${n0(tot.over)} · ${n0(tot.rep)}</b></div>
        <div class="eb-k"><small>Bikes billed</small><b>${n0(tot.n)} / ${n0(list.length)}</b></div></div>
      <div class="eb-acts">${ww ? '<button class="btn" type="button" id="eb-bsave">💾 Save changes</button><button class="btn outline small" type="button" id="eb-bup">⬆ Upload bills (Excel)</button>' : ''}<button class="btn outline small" type="button" id="eb-bdl">⬇ Download Excel</button>
        <span class="eb-sub" style="align-self:center">Type the <b>KM used</b> (and repair cost, if any). Rent and the over-mileage charge are filled from the company's <a href="#" id="eb-tosched">charges schedule</a> — you can change them.</span></div>
      ${(() => { const em = list.filter((b) => { const x = byBike.get(b.id); return x && !(+x.km) && !(+x.amount) && !x.bill_no && !x.note && canWrite(b); }); return em.length ? `<div class="eb-note" style="border-color:#d93025;background:#fff4f3">⚠ <b>${em.length}</b> saved bill(s) of ${ymLabel(ym)} are empty (KM 0, Rs 0) but still count as billed: ${em.map((b) => esc(b.reg_no || b.chassis_no || '')).join(', ')}. <button class="btn small outline" type="button" id="eb-bempty" data-ids="${em.map((b) => b.id).join(',')}" style="margin-left:6px">Remove empty bills…</button></div>` : ''; })()}
      ${noSched.length ? `<div class="eb-note" style="border-color:#e0a02a">No charges schedule for ${noSched.map((c) => esc(c.name)).join(', ')} in ${ymLabel(ym)}, so rent and over-mileage are not filled automatically for these bikes. Add one in <b>Charges schedule</b>.</div>` : ''}
      ${ww ? `<div class="eb-acts" id="eb-bulk" style="align-items:center;margin-top:-2px"><span class="eb-sub"><b>Many bikes at once:</b></span>
        <button class="btn small outline" type="button" data-bs="all" title="Tick every bike shown">☑ All</button><button class="btn small outline" type="button" data-bs="none" title="Untick all">☐ None</button>
        ${d.companies.filter((c) => list.some((b) => b.company_id === c.id && canWrite(b))).map((c) => `<button class="btn small outline" type="button" data-bs="co:${c.id}" title="Tick every ${esc(c.name)} bike shown">${logo(c, 16)} ${esc(c.name)}</button>`).join('')}
        <span class="eb-sub" id="eb-bn">0 selected</span><button class="btn small" type="button" id="eb-bfill" disabled title="Type the amounts once for all ticked bikes — this month or several months">✏ Fill selected…</button></div>` : ''}
      <div class="eb-tw"><table class="eb-t"><thead><tr>${ww ? '<th style="width:30px"><input type="checkbox" id="eb-ball" title="Tick all bikes shown" style="width:auto;height:auto"></th>' : ''}<th>Company</th><th>Reg no</th><th>With</th><th>Used for</th><th>Bill no</th><th class="n">KM used</th><th class="n">Rent (Rs)</th><th class="n" title="KM above the free limit of the company's schedule">Over KM</th><th class="n" title="Worked out from the company's schedule; type a number to change it">Over-mileage (Rs)</th><th class="n">Repair (Rs)</th><th class="n">Total bill</th><th class="n">Rs / km</th><th>Note</th></tr></thead>
      <tbody>${list.map((b) => { const x = byBike.get(b.id) || {}; const w = canWrite(b); const i = d.openIssue.get(b.id); const sc = schedFor(b.company_id, ym); const p = byBike.has(b.id) ? parts(x) : { rent: null, over: null, rep: null };
        const hasP = x.rent != null || x.over_km_cost != null || x.repair_cost != null;
        const inp = (k, v, cls, type, ph) => (w ? `<input data-b="${b.id}" data-k="${k}" class="${cls || ''}" ${type ? `type="${type}" min="0" step="any"` : ''} value="${esc(v ?? '')}" ${ph != null ? `placeholder="${esc(ph)}"` : ''}>` : esc(v ?? '—'));
        const oc = overCalc(sc, x.km);
        return `<tr data-row="${b.id}">${ww ? `<td>${w ? `<input type="checkbox" class="eb-bsel" data-sel="${b.id}" style="width:auto;height:auto">` : ''}</td>` : ''}<td>${logo(coOf(b), 20)}</td><td><b>${esc(b.reg_no || b.chassis_no || '—')}</b></td><td class="w">${esc(holders(i) || '—')}</td><td>${chip(USE, b.use_for)}</td><td>${inp('bill_no', x.bill_no, 'w')}</td>
          <td class="n">${inp('km', x.km, '', 'number')}</td><td class="n">${inp('rent', byBike.has(b.id) ? p.rent : '', '', 'number', sc ? n0(sc.rent) : '')}</td>
          <td class="n" data-ok="${b.id}">${x.km ? n0(x.over_km != null ? x.over_km : oc.over) : '—'}</td>
          <td class="n">${inp('over_km_cost', hasP && x.over_km_cost != null && Math.round(+x.over_km_cost) !== oc.cost ? x.over_km_cost : '', '', 'number', x.km ? n0(oc.cost) : (sc ? 'auto' : ''))}</td>
          <td class="n">${inp('repair_cost', x.repair_cost ? x.repair_cost : '', '', 'number', '0')}</td>
          <td class="n"><b data-tot="${b.id}">${byBike.has(b.id) ? n0(x.amount) : '—'}</b></td>
          <td class="n" data-rk="${b.id}">${x.km ? n2((+x.amount || 0) / x.km) : '—'}</td><td>${inp('note', x.note, 'w')}</td></tr>`; }).join('') || '<tr><td colspan="14" class="hint" style="padding:18px">No bikes.</td></tr>'}</tbody>
      <tfoot><tr><td colspan="${ww ? 6 : 5}">Total ${ymLabel(ym)}</td><td class="n">${n0(tot.km)}</td><td class="n">${n0(tot.rent)}</td><td></td><td class="n">${n0(tot.over)}</td><td class="n">${n0(tot.rep)}</td><td class="n">${n0(tot.amt)}</td><td class="n">${n2(tot.km ? tot.amt / tot.km : 0)}</td><td></td></tr></tfoot></table></div>`;
    wireBar(() => billEntry());
    document.getElementById('eb-bm').onchange = (e) => { if (e.target.value) { E.bym = e.target.value; billEntry(); } };
    const ts = document.getElementById('eb-tosched'); if (ts) ts.onclick = (e) => { e.preventDefault(); E.btab = 'sched'; pageBills(); };
    // one row's numbers from its inputs (empty rent / over-mileage = from the schedule)
    const calcRow = (id) => {
      const g = (k) => box.querySelector(`input[data-b="${id}"][data-k="${k}"]`); const b = d.bikeById.get(id); const sc = schedFor(b && b.company_id, ym);
      const km = +g('km').value || 0, oc = overCalc(sc, km);
      const rent = g('rent').value !== '' ? +g('rent').value || 0 : (sc ? +sc.rent || 0 : 0);
      const over = g('over_km_cost').value !== '' ? +g('over_km_cost').value || 0 : oc.cost;
      const rep = +g('repair_cost').value || 0;
      return { km, rent, over, overKm: oc.over, rep, total: rent + over + rep, sc };
    };
    const changed = new Set();
    const onEdit = (x) => {
      const id = x.dataset.b; changed.add(id); x.classList.add('chg');
      if (x.dataset.k === 'note' || x.dataset.k === 'bill_no') return;
      const r = calcRow(id);
      const ok = box.querySelector(`[data-ok="${id}"]`); if (ok) ok.textContent = r.km ? n0(r.overKm) : '—';
      const oi = box.querySelector(`input[data-b="${id}"][data-k="over_km_cost"]`); if (oi) oi.placeholder = r.km ? n0(overCalc(r.sc, r.km).cost) : '';
      const t = box.querySelector(`[data-tot="${id}"]`); if (t) t.textContent = (r.km || r.rent || r.rep) ? n0(r.total) : '—';
      const rk = box.querySelector(`[data-rk="${id}"]`); if (rk) rk.textContent = r.km ? n2(r.total / r.km) : '—';
    };
    box.querySelectorAll('input[data-b]').forEach((x) => { x.addEventListener('input', () => onEdit(x)); x.addEventListener('change', () => onEdit(x)); });
    const emb = document.getElementById('eb-bempty');
    if (emb) emb.onclick = async () => {
      const ids = emb.dataset.ids.split(',').filter(Boolean);
      if (!isSuperAdmin() && role() === 'inventory_coordinator') { toast('Only the Super Admin can remove saved bills.'); return; }
      const ok = await fhReview({ title: 'Remove empty bills', intro: `These bills of ${ymLabel(ym)} have no KM, no amount, no bill no and no note. After removing them the bikes show as not billed.`, rows: ids.map((id) => { const b = d.bikeById.get(id) || {}; return { what: b.reg_no || b.chassis_no || 'bike', old: 'Empty bill (KM 0 · Rs 0)', now: 'Removed — not billed', kind: 'del' }; }), ok: `Yes, remove ${ids.length}` });
      if (!ok) return;
      let n = 0, e1 = null; for (const id of ids) { const r = await sb.from('ebike_bills').delete().eq('bike_id', id).eq('month', md).select('bike_id'); if (r.error) { e1 = r.error; break; } n += (r.data || []).length; }
      toast(e1 ? err(e1) : `${n} empty bill(s) removed`); await load(true); billEntry();
    };
    const sv = document.getElementById('eb-bsave');
    if (sv) sv.onclick = async () => {
      if (!changed.size) { toast('Nothing changed'); return; }
      // v218: a saved bill whose boxes are ALL emptied is removed (it no longer counts as "billed"); changes to saved bills are shown first
      const blank = (id) => ['bill_no', 'km', 'rent', 'over_km_cost', 'repair_cost', 'note'].every((k) => { const el = box.querySelector(`input[data-b="${id}"][data-k="${k}"]`); return !el || String(el.value).trim() === '' || (k === 'repair_cost' && +el.value === 0); });
      const removes = [...changed].filter((id) => byBike.has(id) && blank(id));
      const rows = [...changed].filter((id) => !removes.includes(id)).map((id) => {
        const g = (k) => box.querySelector(`input[data-b="${id}"][data-k="${k}"]`); const r = calcRow(id);
        return { bike_id: id, month: md, bill_no: (g('bill_no').value || '').trim() || null, km: r.km, rent: r.rent, over_km: r.overKm, over_km_cost: r.over, repair_cost: r.rep, amount: r.total, note: (g('note').value || '').trim() || null, updated_at: new Date().toISOString() };
      }).filter((r) => r.km || r.repair_cost || r.bill_no || r.note || byBike.has(r.bike_id) || (r.rent && box.querySelector(`input[data-b="${r.bike_id}"][data-k="rent"]`).value !== ''));
      if (!rows.length && !removes.length) { toast('Type the KM used first'); return; }
      if (removes.length && !isSuperAdmin() && role() === 'inventory_coordinator') { toast('Only the Super Admin can remove a saved bill. Ask the Super Admin, or type the correct numbers.'); return; }
      const reg = (id) => { const b = d.bikeById.get(id) || {}; return b.reg_no || b.chassis_no || 'bike'; };
      const LBL = { bill_no: 'Bill no', km: ['KM used', n0], rent: ['Rent (Rs)', n0], over_km_cost: ['Over-mileage (Rs)', n0], repair_cost: ['Repair (Rs)', n0], amount: ['Total bill (Rs)', n0], note: 'Note' };
      const groups = [];
      rows.filter((r) => byBike.has(r.bike_id)).forEach((r) => { const ch = fhDiff(byBike.get(r.bike_id), r, LBL); if (ch.length) groups.push({ head: `${reg(r.bike_id)} — saved bill of ${ymLabel(ym)} changes`, rows: ch }); });
      removes.forEach((id) => { const o = byBike.get(id); groups.push({ head: `${reg(id)} — saved bill of ${ymLabel(ym)} will be REMOVED`, rows: [{ what: 'Whole bill', old: `KM ${n0(o.km)} · Rs ${n0(o.amount)}${o.bill_no ? ' · bill ' + o.bill_no : ''}`, now: 'Removed — not billed', kind: 'del' }] }); });
      const nNew = rows.filter((r) => !byBike.has(r.bike_id)).length;
      if (groups.length && window.fhReview) {
        const ok = await fhReview({ title: 'Check before saving the bills', intro: `${groups.length} saved bill(s) of ${ymLabel(ym)} will change${nNew ? `, and ${nNew} new bill(s) will be added` : ''}. Totals, the billing report and savings use these numbers.`, groups, ok: removes.length ? 'Yes, save and remove' : 'Yes, save these changes' });
        if (!ok) return;
      }
      sv.disabled = true;
      let error = null;
      if (rows.length) ({ error } = await sb.from('ebike_bills').upsert(rows, { onConflict: 'bike_id,month' }));
      let nDel = 0;
      if (!error) for (const id of removes) { const r = await sb.from('ebike_bills').delete().eq('bike_id', id).eq('month', md).select('bike_id'); if (r.error) { error = r.error; break; } nDel += (r.data || []).length; }
      sv.disabled = false;
      if (error) { toast(/rent|over_km|repair_cost|column/i.test(error.message || '') ? 'Please run migration_99.sql in Supabase first (new bill columns).' : err(error)); await load(true); billEntry(); return; }
      if (removes.length && nDel < removes.length) toast(`${rows.length} saved · ${removes.length - nDel} bill(s) could not be removed (no permission)`);
      else toast(`${rows.length ? rows.length + ' bill(s) saved' : ''}${rows.length && nDel ? ' · ' : ''}${nDel ? nDel + ' bill(s) removed' : ''} for ${ymLabel(ym)}`);
      await load(true); billEntry();
    };
    // v211: many bikes at once — tick bikes (all / by company), type the amounts once, for this month or several months
    const sels = () => [...box.querySelectorAll('.eb-bsel:checked')].map((x) => x.dataset.sel);
    const upd = () => { const n = sels().length; const bn = document.getElementById('eb-bn'); if (bn) bn.textContent = `${n} selected`; const bf = document.getElementById('eb-bfill'); if (bf) bf.disabled = !n; const all = document.getElementById('eb-ball'); if (all) { const t = box.querySelectorAll('.eb-bsel').length; all.checked = n && n === t; all.indeterminate = n > 0 && n < t; } };
    box.querySelectorAll('.eb-bsel').forEach((c) => { c.onchange = upd; });
    const ba = document.getElementById('eb-ball'); if (ba) ba.onchange = () => { box.querySelectorAll('.eb-bsel').forEach((c) => { c.checked = ba.checked; }); upd(); };
    box.querySelectorAll('[data-bs]').forEach((x) => { x.onclick = () => { const v = x.dataset.bs;
      box.querySelectorAll('.eb-bsel').forEach((c) => { const b = d.bikeById.get(c.dataset.sel); c.checked = v === 'all' ? true : v === 'none' ? false : v.startsWith('co:') ? (b && b.company_id === v.slice(3)) || c.checked : c.checked; });
      upd(); }; });
    const bfl = document.getElementById('eb-bfill');
    if (bfl) bfl.onclick = () => {
      const ids = sels(); if (!ids.length) return;
      openModal(`<h2 style="margin-top:0">Fill ${ids.length} bike${ids.length === 1 ? '' : 's'} at once</h2>
        <p class="hint" style="margin-top:0">Type only what you want to set — <b>empty boxes are left as they are</b>. Empty rent / over-mileage still come from the company's charges schedule.</p>
        <div class="eb-three"><div class="form-row"><label>KM used</label><input type="number" min="0" step="any" id="bf-km"></div>
          <div class="form-row"><label>Rent / bill amount (Rs)</label><input type="number" min="0" step="any" id="bf-rent"></div>
          <div class="form-row"><label>Over-mileage (Rs)</label><input type="number" min="0" step="any" id="bf-ov" placeholder="auto"></div></div>
        <div class="eb-three"><div class="form-row"><label>Repair (Rs)</label><input type="number" min="0" step="any" id="bf-rep"></div>
          <div class="form-row"><label>Bill no</label><input id="bf-no"></div>
          <div class="form-row"><label>Note</label><input id="bf-nt"></div></div>
        <div class="eb-box" style="margin-top:6px"><label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="radio" name="bf-m" value="one" checked style="width:auto;height:auto"> Only ${ymLabel(ym)} — fills the table, then you check and press 💾 Save changes</label>
          <label style="display:flex;gap:8px;align-items:center;font-weight:600;margin-top:6px"><input type="radio" name="bf-m" value="many" style="width:auto;height:auto"> Several months — saved straight away</label>
          <div style="display:flex;gap:8px;align-items:center;margin:6px 0 0 26px;flex-wrap:wrap">From <input type="month" id="bf-f" value="${ym}" max="${thisYm()}" style="width:auto"> to <input type="month" id="bf-t" value="${ym}" max="${thisYm()}" style="width:auto"></div></div>
        <button class="btn-primary" type="button" id="bf-go" style="margin-top:12px">Apply to ${ids.length} bike${ids.length === 1 ? '' : 's'}</button>`);
      const $ = (id) => document.getElementById(id), num = (id) => ($(id).value === '' ? null : +$(id).value), txt = (id) => ($(id).value.trim() || null);
      $('bf-go').onclick = async () => {
        const v = { km: num('bf-km'), rent: num('bf-rent'), over: num('bf-ov'), rep: num('bf-rep'), no: txt('bf-no'), note: txt('bf-nt') };
        if (v.km == null && v.rent == null && v.over == null && v.rep == null && !v.no && !v.note) { toast('Type at least one amount'); return; }
        const mode = document.querySelector('input[name="bf-m"]:checked').value;
        if (mode === 'one') {
          ids.forEach((id) => {
            const set = (k, val) => { const i = box.querySelector(`input[data-b="${id}"][data-k="${k}"]`); if (i && val != null) { i.value = val; i.dispatchEvent(new Event('input', { bubbles: true })); } };
            set('km', v.km); set('rent', v.rent); set('over_km_cost', v.over); set('repair_cost', v.rep); set('bill_no', v.no); set('note', v.note);
          });
          closeModal(); toast(`Filled ${ids.length} bikes — check the table and press 💾 Save changes`); return;
        }
        const f = $('bf-f').value, t = $('bf-t').value; if (!f || !t || t < f) { toast('Choose the months (From must be before To)'); return; }
        const months = []; for (let m = f; m <= t && months.length < 36; m = ymAdd(m, 1)) months.push(m);
        if (!confirm(`Save bills for ${ids.length} bikes × ${months.length} month${months.length === 1 ? '' : 's'} = ${ids.length * months.length} bills (${ymLabel(f)}${months.length > 1 ? ' – ' + ymLabel(t) : ''})?\n\nBills that already exist keep their other numbers; only what you typed is changed.`)) return;
        const rows = [];
        months.forEach((m) => ids.forEach((id) => {
          const b = d.bikeById.get(id); const old = d.bills.find((x) => x.bike_id === id && String(x.month).slice(0, 7) === m) || null; const sc = schedFor(b && b.company_id, m);
          const op = old ? parts(old) : null;
          const km = v.km != null ? v.km : (old ? +old.km || 0 : 0), oc = overCalc(sc, km);
          const rent = v.rent != null ? v.rent : (op ? op.rent : (sc ? +sc.rent || 0 : 0));
          const over = v.over != null ? v.over : (v.km != null || !old ? oc.cost : op.over);
          const repc = v.rep != null ? v.rep : (op ? op.rep : 0);
          rows.push({ bike_id: id, month: m + '-01', km, rent, over_km: oc.over, over_km_cost: over, repair_cost: repc, amount: rent + over + repc, bill_no: v.no != null ? v.no : (old ? old.bill_no : null), note: v.note != null ? v.note : (old ? old.note : null), updated_at: new Date().toISOString() });
        }));
        $('bf-go').disabled = true;
        for (let i = 0; i < rows.length; i += 200) {
          const { error } = await sb.from('ebike_bills').upsert(rows.slice(i, i + 200), { onConflict: 'bike_id,month' });
          if (error) { $('bf-go').disabled = false; toast(/rent|over_km|repair_cost|column/i.test(error.message || '') ? 'Please run migration_99.sql in Supabase first (bill columns).' : err(error)); return; }
        }
        closeModal(); toast(`${rows.length} bills saved`); await load(true); billEntry();
      };
    };
    document.getElementById('eb-bdl').onclick = async () => {
      try { await ensureXLSX(); const rows = list.map((b) => { const x = byBike.get(b.id) || {}; const p = byBike.has(b.id) ? parts(x) : { rent: '', over: '', rep: '' }; return { Month: ymLabel(ym), Company: coOf(b).name || '', 'Reg no': b.reg_no || '', 'Chassis no': b.chassis_no || '', With: holders(d.openIssue.get(b.id)), 'Used for': USE[b.use_for][0], Region: placeName(b), City: b.city || '', 'Bill no': x.bill_no || '', KM: +x.km || 0, Rent: p.rent, 'Over KM': x.over_km != null ? +x.over_km : '', 'Over-mileage': p.over, Repair: p.rep, 'Total bill': +x.amount || 0, 'Rs per km': x.km ? Math.round((x.amount / x.km) * 100) / 100 : '', Note: x.note || '' }; });
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Bills ' + ym); await fhSaveXlsx(wb, 'e-bike-bills-' + ym + '.xlsx'); } catch (e) { toast(String(e.message || e)); }
    };
    const bu = document.getElementById('eb-bup'); if (bu) bu.onclick = () => uploadBills(ym, list);
  }
  function uploadBills(ym, list) {
    openModal(`<h2 style="margin-top:0">Upload bills for ${ymLabel(ym)}</h2>
      <p class="hint" style="margin-top:0">Columns: <b>Reg no</b> (or Chassis no), <b>KM</b>, Rent, Repair, Over-mileage, Bill no, Note. Empty <b>Rent</b> or <b>Over-mileage</b> = from the company's charges schedule. (An old-style file with only <b>Amount</b> still works: Amount is then the whole bill.) Existing bills of this month for the same bikes are replaced. The file is not saved.</p>
      <div class="eb-acts"><button class="btn outline small" type="button" id="eb-btpl">⬇ Template with your bikes</button></div><input type="file" id="eb-bf2" accept=".xlsx,.xls,.csv"><div id="eb-bp" style="margin-top:10px"></div>`);
    const $ = (x) => document.getElementById(x);
    $('eb-btpl').onclick = async () => { try { await ensureXLSX(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Reg no', 'Chassis no', 'KM', 'Rent', 'Repair', 'Over-mileage', 'Bill no', 'Note'], ...list.filter(canWrite).map((b) => { const sc = schedFor(b.company_id, ym); return [b.reg_no || '', b.chassis_no || '', '', sc ? sc.rent : '', '', '', '', '']; })]), 'Bills'); XLSX.writeFile(wb, 'e-bike-bills-template-' + ym + '.xlsx'); } catch (e) { toast(String(e.message || e)); } };
    $('eb-bf2').onchange = async () => {
      const f = $('eb-bf2').files[0]; if (!f) return; let raw;
      try { await ensureXLSX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }); raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }); } catch (_e) { toast('Could not read the file'); return; }
      const g = (r, ...names) => { const keys = Object.keys(r); for (const n of names) { const k = keys.find((x) => lc(x).replace(/[^a-z]/g, '') === n); if (k != null && String(r[k]).trim() !== '') return String(r[k]).trim(); } return ''; };
      const ok = [], bad = []; const seen = new Set();
      raw.forEach((r, ix) => {
        const reg = g(r, 'regno', 'registrationno', 'reg'); const chs = g(r, 'chassisno', 'chassis'); if (!reg && !chs) return;
        const b = E.d.bikes.find((x) => (reg && lc(x.reg_no) === lc(reg)) || (chs && lc(x.chassis_no) === lc(chs)));
        if (!b) { bad.push(`Row ${ix + 2}: bike ${reg || chs} not found`); return; }
        if (!canWrite(b)) { bad.push(`Row ${ix + 2}: no permission for ${reg || chs}`); return; }
        if (seen.has(b.id)) { bad.push(`Row ${ix + 2}: ${reg || chs} is twice in the file`); return; } seen.add(b.id);
        const num = (v) => +String(v || '0').replace(/[, ]/g, '') || 0;
        const km = num(g(r, 'km', 'kmused', 'kms')), sc = schedFor(b.company_id, ym), oc = overCalc(sc, km);
        const rentS = g(r, 'rent', 'monthlyrent'), repS = g(r, 'repair', 'repaircost', 'repairs'), ovS = g(r, 'overmileage', 'overmileagecost', 'overkmcost', 'extrakm'), amtS = g(r, 'amount', 'bill', 'billamount');
        const row = { bike_id: b.id, month: ym + '-01', km, bill_no: g(r, 'billno', 'invoiceno') || null, note: g(r, 'note', 'remark') || null, updated_at: new Date().toISOString() };
        if (!rentS && !repS && !ovS && amtS && !sc) Object.assign(row, { amount: num(amtS) });   // old-style file: Amount = whole bill
        else { const rent = rentS ? num(rentS) : (sc ? +sc.rent || 0 : num(amtS)), over = ovS ? num(ovS) : oc.cost, repc = num(repS); Object.assign(row, { rent, over_km: oc.over, over_km_cost: over, repair_cost: repc, amount: rent + over + repc }); }
        ok.push(row);
      });
      $('eb-bp').innerHTML = `<p><span class="eb-good">${ok.length} bills ready</span>${bad.length ? ` · <span class="eb-bad">${bad.length} problems</span>` : ''}</p>${bad.length ? `<div class="eb-box" style="max-height:150px;overflow:auto;font-size:12.5px">${bad.map(esc).join('<br>')}</div>` : ''}${ok.length ? `<button class="btn-primary" type="button" id="eb-bpgo">Save ${ok.length} bills for ${ymLabel(ym)}</button>` : ''}`;
      const go = $('eb-bpgo'); if (go) go.onclick = async () => {
        const have = new Map(E.d.bills.filter((x) => String(x.month).slice(0, 7) === ym).map((x) => [x.bike_id, x]));
        const LBL = { bill_no: 'Bill no', km: ['KM used', n0], rent: ['Rent (Rs)', n0], over_km_cost: ['Over-mileage (Rs)', n0], repair_cost: ['Repair (Rs)', n0], amount: ['Total bill (Rs)', n0], note: 'Note' };
        const groups = ok.filter((x) => have.has(x.bike_id)).map((x) => ({ head: `${(E.d.bikeById.get(x.bike_id) || {}).reg_no || 'bike'} — saved bill of ${ymLabel(ym)}`, rows: fhDiff(have.get(x.bike_id), x, LBL) })).filter((g) => g.rows.length);
        if (groups.length && window.fhReview && !(await fhReview({ title: 'This file changes saved bills', intro: `${groups.length} bill(s) of ${ymLabel(ym)} are already saved and will be overwritten by the file${ok.length - groups.length ? `; ${ok.length - groups.length} other row(s) are new or unchanged` : ''}.`, groups }))) return;
        go.disabled = true; const { error } = await sb.from('ebike_bills').upsert(ok, { onConflict: 'bike_id,month' }); if (error) { go.disabled = false; toast(err(error)); return; } closeModal(); toast(ok.length + ' bills saved'); await load(true); billEntry(); };
    };
  }
  const GROUPS = { month: 'Month', company: 'Company', region: 'Region', city: 'City', use: 'Riders / couriers', bike: 'Bike' };
  function groupKey(by, b, ym) {
    if (by === 'month') return [ym, ymLabel(ym)];
    if (by === 'company') { const c = coOf(b); return [c.id || '-', c.name || '—']; }
    if (by === 'region') { const id = ebOf(b) || b.region_id || '-'; return [id, placeName(b) || '(no region)']; }
    if (by === 'city') return [lc(b.city) || '-', b.city || '(no city)'];
    if (by === 'use') return [b.use_for, (USE[b.use_for] || [b.use_for])[0]];
    return [b.id, (b.reg_no || b.chassis_no || '—') + ' · ' + (coOf(b).code || '')];
  }
  function rangeBar(o, id) {
    return `<div class="eb-bar"><label class="eb-sub">From</label><input type="month" id="${id}-f" value="${o.from}" max="${thisYm()}"><label class="eb-sub">to</label><input type="month" id="${id}-t" value="${o.to}" max="${thisYm()}">
      <select id="${id}-by">${Object.keys(GROUPS).map((k) => `<option value="${k}" ${o.by === k ? 'selected' : ''}>By ${GROUPS[k].toLowerCase()}</option>`).join('')}</select></div>`;
  }
  function wireRange(o, id, redraw) {
    document.getElementById(id + '-f').onchange = (e) => { if (e.target.value) { o.from = e.target.value; redraw(); } };
    document.getElementById(id + '-t').onchange = (e) => { if (e.target.value) { o.to = e.target.value; redraw(); } };
    document.getElementById(id + '-by').onchange = (e) => { o.by = e.target.value; redraw(); };
  }
  function billReport() {
    const d = E.d; const box = document.getElementById('eb-bb'); const o = E.rep;
    const inR = (ym) => ym >= o.from && ym <= o.to;
    const bikes = new Map(d.bikes.filter((b) => bikeMatch(b, { ...E.f, st: '', q: '' })).map((b) => [b.id, b]));
    const g = new Map();
    const add = (key, name) => { let x = g.get(key); if (!x) g.set(key, x = { name, bikes: new Set(), amt: 0, km: 0, paid: 0, exp: 0, rep: 0 }); return x; };
    d.bills.forEach((r) => { const ym = String(r.month).slice(0, 7); const b = bikes.get(r.bike_id); if (!b || !inR(ym)) return; const [k, n] = groupKey(o.by, b, ym); const x = add(k, n); x.bikes.add(b.id); x.amt += +r.amount || 0; x.km += +r.km || 0; if (r.paid) x.paid += +r.amount || 0; });
    d.exps.forEach((r) => { const ym = String(r.exp_date).slice(0, 7); if (!inR(ym)) return; const b = r.bike_id ? bikes.get(r.bike_id) : null; if (r.bike_id && !b) return;
      if (!b) { if (o.by === 'month') add(ym, ymLabel(ym)).exp += +r.amount || 0; else if (o.by === 'company' && r.company_id) { const c = d.coById.get(r.company_id) || {}; add(c.id, c.name).exp += +r.amount || 0; } else add('-gen', 'General (no bike)').exp += +r.amount || 0; return; }
      const [k, n] = groupKey(o.by, b, ym); add(k, n).exp += +r.amount || 0; });
    d.faults.forEach((r) => { if (!r.cost) return; const ym = String(r.returned_date || r.reported_date).slice(0, 7); const b = bikes.get(r.bike_id); if (!b || !inR(ym)) return; const [k, n] = groupKey(o.by, b, ym); add(k, n).rep += +r.cost || 0; });
    const rows = [...g.entries()].sort((a, b) => (o.by === 'month' ? a[0].localeCompare(b[0]) : (b[1].amt + b[1].exp + b[1].rep) - (a[1].amt + a[1].exp + a[1].rep)));
    const T = rows.reduce((a, [, x]) => ({ amt: a.amt + x.amt, km: a.km + x.km, paid: a.paid + x.paid, exp: a.exp + x.exp, rep: a.rep + x.rep }), { amt: 0, km: 0, paid: 0, exp: 0, rep: 0 });
    const allCost = T.amt + T.exp + T.rep;
    box.innerHTML = `${filterBar(d)}${rangeBar(o, 'eb-r')}
      <div class="eb-kpis"><div class="eb-k hero"><small>Total cost ${ymLabel(o.from)} – ${ymLabel(o.to)}</small><b>${rs(allCost)}</b><em>bills + expenses + repairs</em></div>
        <div class="eb-k"><small>Bills</small><b>${rs(T.amt)}</b><em>${n0(T.km)} km · Rs ${n2(T.km ? T.amt / T.km : 0)}/km</em></div><div class="eb-k"><small>Other expenses</small><b>${rs(T.exp)}</b></div><div class="eb-k"><small>Repairs</small><b>${rs(T.rep)}</b></div>
        <div class="eb-k"><small>All-in cost per km</small><b>${n2(T.km ? allCost / T.km : 0)}</b></div></div>
      <div class="eb-acts"><button class="btn outline small" type="button" id="eb-rdl">⬇ Download Excel</button></div>
      <div class="eb-tw"><table class="eb-t"><thead><tr><th>${GROUPS[o.by]}</th><th class="n">Bikes billed</th><th class="n">KM</th><th class="n">Bills (Rs)</th><th class="n">Rs / km</th><th class="n">Expenses</th><th class="n">Repairs</th><th class="n">Total cost</th><th class="n">Share</th></tr></thead>
      <tbody>${rows.map(([, x]) => { const tc = x.amt + x.exp + x.rep; return `<tr><td>${esc(x.name)}</td><td class="n">${x.bikes.size}</td><td class="n">${n0(x.km)}</td><td class="n">${n0(x.amt)}</td><td class="n">${x.km ? n2(x.amt / x.km) : '—'}</td><td class="n">${n0(x.exp)}</td><td class="n">${n0(x.rep)}</td><td class="n"><b>${n0(tc)}</b></td><td class="n">${pct(tc, allCost)}%</td></tr>`; }).join('') || '<tr><td colspan="9" class="hint" style="padding:18px">No bills or expenses in this period.</td></tr>'}</tbody>
      <tfoot><tr><td>Total</td><td></td><td class="n">${n0(T.km)}</td><td class="n">${n0(T.amt)}</td><td class="n">${n2(T.km ? T.amt / T.km : 0)}</td><td class="n">${n0(T.exp)}</td><td class="n">${n0(T.rep)}</td><td class="n">${n0(allCost)}</td><td class="n">100%</td></tr></tfoot></table></div>`;
    wireBar(() => billReport()); wireRange(o, 'eb-r', () => billReport());
    document.getElementById('eb-rdl').onclick = async () => {
      try { await ensureXLSX(); const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map(([, x]) => ({ [GROUPS[o.by]]: x.name, 'Bikes billed': x.bikes.size, KM: x.km, Bills: x.amt, 'Rs per km': x.km ? Math.round((x.amt / x.km) * 100) / 100 : '', Expenses: x.exp, Repairs: x.rep, 'Total cost': x.amt + x.exp + x.rep }))), 'Report');
        const det = []; d.bills.forEach((r) => { const ym = String(r.month).slice(0, 7); const b = bikes.get(r.bike_id); if (!b || !inR(ym)) return; det.push({ Month: ymLabel(ym), Company: coOf(b).name || '', 'Reg no': b.reg_no || '', 'Chassis no': b.chassis_no || '', 'Used for': USE[b.use_for][0], Region: placeName(b), City: b.city || '', 'Bill no': r.bill_no || '', Amount: +r.amount || 0, KM: +r.km || 0 }); });
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(det.length ? det : [{ Month: 'No bills' }]), 'All bills');
        XLSX.writeFile(wb, `e-bike-billing-${o.from}-to-${o.to}.xlsx`); } catch (e) { toast(String(e.message || e)); }
    };
  }
  function expenses() {
    const d = E.d; const box = document.getElementById('eb-bb');
    const top = document.getElementById('topbar-actions');
    top.innerHTML = anyWrite() ? '<button class="btn" type="button" id="eb-xadd">+ Add expense</button>' : '';
    const xa = document.getElementById('eb-xadd'); if (xa) xa.onclick = () => expForm(null);
    const list = d.exps.filter((x) => { if (!x.bike_id) return !E.f.reg && !E.f.city && !E.f.use && (!E.f.co || x.company_id === E.f.co); const b = d.bikeById.get(x.bike_id); return b && bikeMatch(b, { ...E.f, st: '' }); }).slice().sort((a, b) => String(b.exp_date).localeCompare(String(a.exp_date)));
    const tot = list.reduce((a, x) => a + (+x.amount || 0), 0);
    box.innerHTML = `${filterBar(d, { search: true, extra: `<span class="eb-sub" style="margin-left:auto">Total: <b>${rs(tot)}</b></span>` })}
      <div class="eb-note">Costs other than the monthly bill: purchase, registration, insurance, accessories, battery, etc. Repair costs are entered on the Repairs page. A company-wide cost can be saved without a bike.</div>
      <div class="eb-tw"><table class="eb-t"><thead><tr><th>Date</th><th>Type</th><th>Bike</th><th>Company</th><th class="n">Amount</th><th>Note</th><th></th></tr></thead>
      <tbody>${list.map((x) => { const b = x.bike_id ? d.bikeById.get(x.bike_id) : null; const c = b ? coOf(b) : d.coById.get(x.company_id) || {}; const w = b ? canWrite(b) : full();
        return `<tr><td>${fd(x.exp_date)}</td><td>${esc(x.kind)}</td><td>${b ? `<b>${esc(b.reg_no || b.chassis_no || '')}</b>` : '<span class="eb-sub">General</span>'}</td><td>${c.name ? logo(c, 20) : '—'}</td><td class="n">${n0(x.amount)}</td><td class="w">${esc(x.note || '')}</td>
        <td>${w ? `<button class="btn small outline" type="button" data-xe="${x.id}">✎</button>${isSuperAdmin() ? `<button class="btn small outline" type="button" data-xd="${x.id}">✕</button>` : ''}` : ''}</td></tr>`; }).join('') || '<tr><td colspan="7" class="hint" style="padding:18px">No expenses yet.</td></tr>'}</tbody></table></div>`;
    wireBar(() => expenses());
    box.querySelectorAll('[data-xe]').forEach((x) => { x.onclick = () => expForm(d.exps.find((e) => e.id === x.dataset.xe)); });
    box.querySelectorAll('[data-xd]').forEach((x) => { x.onclick = async () => { if (!confirm('Delete this expense?')) return; const { error } = await sb.from('ebike_expenses').delete().eq('id', x.dataset.xd); if (error) { toast(err(error)); return; } toast('Deleted'); await load(true); expenses(); }; });
  }
  function expForm(x) {
    const d = E.d; const bikes = d.bikes.filter(canWrite);
    openModal(`<h2 style="margin-top:0">${x ? 'Edit expense' : 'Add expense'}</h2><form id="eb-xf">
      <div class="eb-three"><div class="form-row"><label>Date</label><input type="date" id="eb-xd" value="${esc(x ? x.exp_date : today())}" required></div><div class="form-row"><label>Type</label><select id="eb-xk">${EXP.map((k) => `<option ${x && x.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div><div class="form-row"><label>Amount (Rs)</label><input type="number" min="0" id="eb-xa" value="${esc(x ? x.amount : '')}" required></div></div>
      <div class="eb-two"><div class="form-row"><label>Bike</label><select id="eb-xb">${full() ? '<option value="">— General (no bike) —</option>' : ''}${bikes.map((b) => `<option value="${b.id}" ${x && x.bike_id === b.id ? 'selected' : ''}>${esc(b.reg_no || b.chassis_no || '')} · ${esc(coOf(b).code || '')}</option>`).join('')}</select></div>
        <div class="form-row"><label>Company (for a general cost)</label><select id="eb-xc"><option value="">—</option>${d.companies.map((c) => `<option value="${c.id}" ${x && x.company_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div></div>
      <div class="form-row"><label>Note</label><input id="eb-xn" value="${esc(x ? x.note || '' : '')}"></div><button class="btn-primary" type="submit" id="eb-xgo">Save</button></form>`);
    const $ = (q) => document.getElementById(q);
    $('eb-xf').onsubmit = async (ev) => {
      ev.preventDefault();
      const bid = $('eb-xb').value || null; const b = bid ? d.bikeById.get(bid) : null;
      const p = { exp_date: $('eb-xd').value, kind: $('eb-xk').value, amount: +$('eb-xa').value || 0, bike_id: bid, company_id: b ? b.company_id : ($('eb-xc').value || null), note: $('eb-xn').value.trim() || null };
      $('eb-xgo').disabled = true;
      const r = x ? await sb.from('ebike_expenses').update(p).eq('id', x.id) : await sb.from('ebike_expenses').insert(p);
      $('eb-xgo').disabled = false; if (r.error) { toast(err(r.error)); return; }
      closeModal(); toast('Saved'); await load(true); expenses();
    };
  }

  // ---------------------------------------------------------------- SAVINGS
  async function pageSavings() {
    const d = E.d; const main = document.getElementById('main-content'); const o = E.sav;
    const rates = await fuelRates();
    const cfg = d.set.fuel_rate || {};
    const bikes = new Map(d.bikes.filter((b) => bikeMatch(b, { ...E.f, st: '', q: '' })).map((b) => [b.id, b]));
    const g = new Map(); const used = new Map();
    d.bills.forEach((r) => {
      const ym = String(r.month).slice(0, 7); const b = bikes.get(r.bike_id); if (!b || ym < o.from || ym > o.to) return;
      const rt = rateFor(rates, b.use_for, ym); used.set(b.use_for + '|' + ym, Object.assign({ label: (USE[b.use_for] || [''])[0] + ' · ' + ymLabel(ym) }, rt));
      const [k, n] = groupKey(o.by, b, ym);
      let x = g.get(k); if (!x) g.set(k, x = { key: k, name: n, km: 0, bill: 0, fuel: 0 });
      x.km += +r.km || 0; x.bill += +r.amount || 0; x.fuel += (+r.km || 0) * rt.rate;
    });
    const rows = [...g.values()].sort((a, b) => (o.by === 'month' ? String(a.key).localeCompare(String(b.key)) : (b.fuel - b.bill) - (a.fuel - a.bill)));
    const T = rows.reduce((a, x) => ({ km: a.km + x.km, bill: a.bill + x.bill, fuel: a.fuel + x.fuel }), { km: 0, bill: 0, fuel: 0 });
    const save = T.fuel - T.bill;
    const maxV = Math.max(1, ...rows.map((x) => Math.max(x.fuel, x.bill)));
    main.innerHTML = `
      <div class="eb-note">For each monthly bill: <b>e-bike cost</b> = the total bill (rent + over-mileage + repair). <b>Fuel cost</b> = all KM used (including the KM above the free limit) × fuel Rs per km — no maintenance is added, because the fuel Rs per km already covers it. ${cfg.mode === 'manual' ? 'Using the <b>typed rates per month</b> from E-Bike Access & Settings (see “Fuel rates used”).' : 'Rs per km comes from <b>Fuel Trends</b> for the same month (Home Sampling bikes use the Home Sampling category, courier bikes the Courier category; if that month is not uploaded yet, the latest earlier month is used).'} ${full() ? 'You can switch to a typed rate in E-Bike Access & Settings.' : ''}</div>
      ${filterBar(d)}${rangeBar(o, 'eb-s')}
      <div class="eb-kpis"><div class="eb-k hero"><small>Saving ${ymLabel(o.from)} – ${ymLabel(o.to)}</small><b>${rs(save)}</b><em>${pct(save, T.fuel)}% less than fuel</em></div>
        <div class="eb-k"><small>KM on e-bikes</small><b>${n0(T.km)}</b></div><div class="eb-k"><small>E-bike bills</small><b>${rs(T.bill)}</b><em>Rs ${n2(T.km ? T.bill / T.km : 0)} per km</em></div>
        <div class="eb-k"><small>Same KM on fuel bikes</small><b>${rs(T.fuel)}</b><em>Rs ${n2(T.km ? T.fuel / T.km : 0)} per km</em></div></div>
      <div class="eb-grid"><div class="eb-card"><h3>E-bike bill vs fuel cost</h3>${rows.length ? `<div class="eb-hb">${rows.slice(0, 14).map((x) => `<div><span title="${esc(x.name)}">${esc(x.name)}</span><i style="display:flex;flex-direction:column;gap:2px;height:14px;background:none"><em class="a" style="height:6px;width:${Math.max(2, Math.round((x.fuel / maxV) * 100))}%"></em><em style="height:6px;width:${Math.max(2, Math.round((x.bill / maxV) * 100))}%"></em></i><strong class="${x.fuel - x.bill >= 0 ? 'eb-good' : 'eb-bad'}">${n0(x.fuel - x.bill)}</strong></div>`).join('')}</div>
        <div class="eb-sub" style="margin-top:8px"><span style="display:inline-block;width:10px;height:6px;border-radius:3px;background:#e0a02a"></span> fuel cost &nbsp; <span style="display:inline-block;width:10px;height:6px;border-radius:3px;background:#1E2A6E"></span> e-bike bill &nbsp; · right: saving (Rs)</div>` : '<p class="hint">No bills in this period.</p>'}</div>
        <div class="eb-card"><h3>Fuel rates used</h3>${used.size ? `<table class="eb-t"><tbody>${[...used.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(0, 24).map(([k, v]) => `<tr><td>${esc(v.label)}</td><td class="n">Rs ${n2(v.rate)}/km</td><td class="eb-sub">${esc(v.src)}</td></tr>`).join('')}</tbody></table>` : '<p class="hint">—</p>'}</div></div>
      <div class="eb-acts"><button class="btn outline small" type="button" id="eb-sdl">⬇ Download Excel</button></div>
      <div class="eb-tw free"><table class="eb-t"><thead><tr><th>${GROUPS[o.by]}</th><th class="n">KM</th><th class="n">E-bike bill</th><th class="n">E-bike Rs/km</th><th class="n">Fuel Rs/km</th><th class="n">Fuel cost (same KM)</th><th class="n">Saving (Rs)</th><th class="n">Saving %</th></tr></thead>
      <tbody>${rows.map((x) => `<tr><td>${esc(x.name)}</td><td class="n">${n0(x.km)}</td><td class="n">${n0(x.bill)}</td><td class="n">${x.km ? n2(x.bill / x.km) : '—'}</td><td class="n">${x.km ? n2(x.fuel / x.km) : '—'}</td><td class="n">${n0(x.fuel)}</td><td class="n ${x.fuel - x.bill >= 0 ? 'eb-good' : 'eb-bad'}">${n0(x.fuel - x.bill)}</td><td class="n">${pct(x.fuel - x.bill, x.fuel)}%</td></tr>`).join('') || '<tr><td colspan="8" class="hint" style="padding:18px">Add monthly bills (with KM) on the Billing page to see savings.</td></tr>'}</tbody>
      <tfoot><tr><td>Total</td><td class="n">${n0(T.km)}</td><td class="n">${n0(T.bill)}</td><td class="n">${n2(T.km ? T.bill / T.km : 0)}</td><td class="n">${n2(T.km ? T.fuel / T.km : 0)}</td><td class="n">${n0(T.fuel)}</td><td class="n">${n0(save)}</td><td class="n">${pct(save, T.fuel)}%</td></tr></tfoot></table></div>`;
    wireBar(() => pageSavings()); wireRange(o, 'eb-s', () => pageSavings());
    const dlb = document.getElementById('eb-sdl'); if (dlb) dlb.onclick = async () => { try { await ensureXLSX(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map((x) => ({ [GROUPS[o.by]]: x.name, KM: x.km, 'E-bike bill': x.bill, 'E-bike Rs/km': x.km ? +(x.bill / x.km).toFixed(2) : '', 'Fuel Rs/km': x.km ? +(x.fuel / x.km).toFixed(2) : '', 'Fuel cost (same KM)': Math.round(x.fuel), Saving: Math.round(x.fuel - x.bill), 'Saving %': pct(x.fuel - x.bill, x.fuel) }))), 'Savings'); XLSX.writeFile(wb, `e-bike-savings-${o.from}-to-${o.to}.xlsx`); } catch (e) { toast(String(e.message || e)); } };
  }

  // ---------------------------------------------------------------- ACCESS & SETTINGS
  async function pageAccess() {
    const d = E.d; const main = document.getElementById('main-content');
    const people = await loadPeople();
    let acc = [];
    try { const r = await sb.from('ebike_access').select('*'); acc = r.data || []; } catch (_e) { /* */ }
    const pName = (id) => (people.find((p) => p.id === id) || {}).name || '(unknown user)';
    const pRole = (id) => (people.find((p) => p.id === id) || {}).role;
    const ct = d.set.courier_total || {}; const fr = d.set.fuel_rate || {};
    const cs = cities(d);
    main.innerHTML = `
      <div class="eb-card" style="margin-bottom:14px"><h3>Who can do what — without any setting</h3>
        <div class="eb-sub" style="line-height:1.7">• <b>Super Admin</b> and <b>Inventory Coordinator</b>: everything (add, issue, repairs, bills, settings).<br>
        • <b>Courier Supervisor</b>: manages courier e-bikes and sees courier Fuel Trends.<br>• <b>Admin</b>: sees everything, changes nothing.<br>
        • <b>Area Incharge, Regional POC, Coordinator</b>: see their own regions, change nothing.<br>• <b>Riders / anyone holding a bike</b>: “My E-Bike” and fault reporting.<br>
        • Anyone else (e.g. a <b>General user</b>), or to give more: add the person below with the pages, regions, cities and riders / couriers they may see, and tick “Can manage” to let them add, issue and bill inside that scope.</div></div>
      ${isSuperAdmin() ? `<div class="eb-card" style="margin-bottom:14px"><h3>People with e-bike access <button class="btn small" type="button" id="eb-aadd" style="margin-left:auto">+ Give access</button></h3>
        <div class="eb-tw free"><table class="eb-t"><thead><tr><th>Person</th><th>Can manage</th><th>Pages</th><th>Regions</th><th>Cities</th><th>Riders / couriers</th><th></th></tr></thead><tbody>
        ${acc.map((a) => `<tr><td><b>${esc(pName(a.user_id))}</b><div class="eb-sub">${esc(ROLE_LABEL[pRole(a.user_id)] || '')}</div></td><td>${a.can_manage ? '<span class="eb-good">✓ Yes</span>' : 'Read only'}</td>
          <td class="w">${(a.pages || []).length ? a.pages.map((p) => esc(NAV_LABEL[p] || p)).join(', ') : 'All pages'}</td><td class="w">${(a.region_ids || []).length ? a.region_ids.map((r) => esc(ebName(r) || regName(r))).join(', ') : 'All'}</td>
          <td class="w">${(a.cities || []).length ? esc(a.cities.join(', ')) : 'All'}</td><td>${(a.uses || []).length ? a.uses.map((u) => esc(USE[u][0])).join(', ') : 'All'}</td>
          <td><button class="btn small outline" type="button" data-ae="${a.user_id}">✎</button><button class="btn small outline" type="button" data-ad="${a.user_id}">✕</button></td></tr>`).join('') || '<tr><td colspan="7" class="hint">Nobody added yet.</td></tr>'}</tbody></table></div></div>` : ''}
      ${EBR.ok ? `<div class="eb-card" style="margin-bottom:14px" id="eb-regcard"></div>` : '<div class="eb-note">Run <b>migration_86.sql</b> to add e-bike regions (e.g. “Lahore” for Lahore Center, North, South and DHA; courier regions with their own names).</div>'}
      <div class="eb-card" style="margin-bottom:14px" id="eb-ratecard"></div>
      <div class="eb-grid">
        <div class="eb-card"><h3>Companies</h3>${d.companies.map((c) => `<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px">${logo(c, 30)}<div style="flex:1"><b>${esc(c.name)}</b> <span class="eb-sub">${esc(c.code)}${c.contact ? ' · ' + esc(c.contact) : ''}${c.active === false ? ' · not used' : ''}</span></div><button class="btn small outline" type="button" data-ce="${c.id}">✎</button></div>`).join('')}
          <button class="btn outline small" type="button" id="eb-cadd">+ Add company</button></div>
        ${EBR.ok ? '' : `<div class="eb-card"><h3>Total couriers (for “Couriers pending”)</h3><p class="eb-sub" style="margin-top:0">Run migration_86 to set couriers per region. For now: type how many there are. Leave a city empty if not needed.</p><form id="eb-ctf">
          <div class="form-row"><label>All couriers (whole company)</label><input type="number" min="0" id="eb-ct-all" value="${esc(ct._all ?? '')}"></div>
          <div style="max-height:220px;overflow:auto">${cs.map((c) => `<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><span style="flex:1">${esc(c)}</span><input type="number" min="0" data-ct="${esc(c)}" value="${esc(ct[c] ?? '')}" style="width:90px;height:32px;border:1px solid #dfe3ee;border-radius:7px;padding:0 7px"></div>`).join('')}</div>
          <button class="btn small" type="submit">Save</button></form></div>`}
      </div>`;
    const setSave = async (key, value) => { const { error } = await sb.from('ebike_settings').upsert({ key, value, updated_at: new Date().toISOString() }); if (error) { toast(err(error)); return false; } toast('Saved'); fuelCache = null; await load(true); return true; };
    if (EBR.ok) regionCard(document.getElementById('eb-regcard'));
    rateCard(document.getElementById('eb-ratecard'), setSave);
    if (document.getElementById('eb-ctf')) document.getElementById('eb-ctf').onsubmit = async (ev) => { ev.preventDefault(); const o = {}; const all = document.getElementById('eb-ct-all').value; if (all !== '') o._all = +all; document.querySelectorAll('[data-ct]').forEach((x) => { if (x.value !== '') o[x.dataset.ct] = +x.value; }); await setSave('courier_total', o); };
    document.querySelectorAll('[data-ce]').forEach((x) => { x.onclick = () => coForm(d.coById.get(x.dataset.ce)); });
    document.getElementById('eb-cadd').onclick = () => coForm(null);
    const aa = document.getElementById('eb-aadd'); if (aa) aa.onclick = () => accForm(null, people, acc);
    document.querySelectorAll('[data-ae]').forEach((x) => { x.onclick = () => accForm(acc.find((a) => a.user_id === x.dataset.ae), people, acc); });
    document.querySelectorAll('[data-ad]').forEach((x) => { x.onclick = async () => { if (!confirm('Remove e-bike access for ' + pName(x.dataset.ad) + '?')) return; const { error } = await sb.from('ebike_access').delete().eq('user_id', x.dataset.ad); if (error) { toast(err(error)); return; } toast('Removed'); pageAccess(); }; });
  }
  // ---------------------------------------------------------------- e-bike regions (migration_86)
  function regionCard(box) {
    const list = EBR.list.slice().sort((a, b) => (a.use_for || '').localeCompare(b.use_for || '') || a.name.localeCompare(b.name));
    const usedHs = new Set(list.flatMap((r) => r.hs_region_ids || []));
    const free = regAll().filter((r) => r.active !== false && !usedHs.has(r.id));
    box.innerHTML = `<h3>E-bike regions & cities <button class="btn small" type="button" id="eb-radd" style="margin-left:auto">+ Add region</button></h3>
      <p class="eb-sub" style="margin:-4px 0 8px">The e-bike project uses its own regions: e.g. <b>Lahore</b> (Home Sampling) holds Lahore Center, North, South and DHA, so stock in hand and issuance are counted for Lahore as a whole. Courier regions can have their own names. Each region lists its cities / sub-areas.</p>
      ${free.length ? `<div class="eb-note">Home Sampling regions not in any e-bike region yet: <b>${esc(free.map((r) => r.name).join(', '))}</b>. <button class="btn small" type="button" id="eb-rsug">✨ Make e-bike regions from them</button></div>` : ''}
      <div class="eb-tw free"><table class="eb-t"><thead><tr><th>Region</th><th>For</th><th>Home Sampling regions inside</th><th>Cities / sub-areas</th><th class="n">Couriers (total)</th><th class="n">Bikes</th><th></th></tr></thead><tbody>
      ${list.map((r) => `<tr><td><b>${esc(r.name)}</b>${r.active === false ? ' <span class="eb-chip x">not used</span>' : ''}</td><td>${r.use_for === 'all' ? 'Riders & couriers' : esc((USE[r.use_for] || [r.use_for])[0])}</td>
        <td class="w">${esc((r.hs_region_ids || []).map(regName).filter(Boolean).join(', ') || '—')}</td><td class="w">${esc(ebCities(r.id).join(', ') || '—')}</td><td class="n">${r.couriers_total != null ? n0(r.couriers_total) : '—'}</td>
        <td class="n">${n0((E.d ? E.d.bikes : []).filter((b) => ebOf(b) === r.id).length)}</td><td><button class="btn small outline" type="button" data-re="${r.id}">✎</button></td></tr>`).join('') || '<tr><td colspan="7" class="hint">No e-bike regions yet.</td></tr>'}</tbody></table></div>`;
    box.querySelector('#eb-radd').onclick = () => regForm(null);
    box.querySelectorAll('[data-re]').forEach((x) => { x.onclick = () => regForm(ebrById(x.dataset.re)); });
    const sg = box.querySelector('#eb-rsug'); if (sg) sg.onclick = () => suggestRegions(free);
  }
  // group Home Sampling regions by their shared city word ("Lahore Center", "Lahore South 1", "DHA Lahore" → Lahore)
  async function suggestRegions(free) {
    const GEN = new Set(['center', 'centre', 'central', 'north', 'south', 'east', 'west', 'city', 'cantt', 'dha', 'phase', 'town', 'region', 'zone', 'new', 'old', 'upper', 'lower', 'main']);
    const words = (n) => String(n || '').split(/[^A-Za-z]+/).filter((w) => w.length > 2 && !GEN.has(w.toLowerCase()));
    const freq = {}; regAll().forEach((r) => new Set(words(r.name).map((w) => w.toLowerCase())).forEach((w) => { freq[w] = (freq[w] || 0) + 1; }));
    const groups = {};
    free.forEach((r) => { const ws = words(r.name); const best = ws.sort((a, b) => (freq[b.toLowerCase()] || 0) - (freq[a.toLowerCase()] || 0))[0]; const key = best ? best[0].toUpperCase() + best.slice(1).toLowerCase() : r.name; (groups[key] = groups[key] || []).push(r); });
    const lines = Object.entries(groups).map(([k, rs]) => `${k}: ${rs.map((r) => r.name).join(', ')}`).join('\n');
    if (!confirm(`Make these e-bike regions (Home Sampling)?\n\n${lines}\n\nYou can rename, move or add cities afterwards.`)) return;
    for (const [k, rs] of Object.entries(groups)) {
      const ex = EBR.list.find((r) => lc(r.name) === lc(k) && usesOk(r, 'home_sampling'));
      if (ex) await sb.from('ebike_regions').update({ hs_region_ids: [...new Set([...(ex.hs_region_ids || []), ...rs.map((r) => r.id)])] }).eq('id', ex.id);
      else await sb.from('ebike_regions').insert({ name: k, use_for: 'home_sampling', hs_region_ids: rs.map((r) => r.id) });
    }
    toast('E-bike regions made'); await load(true); pageAccess();
  }
  function regForm(r) {
    const used = new Map(); EBR.list.forEach((x) => { if (!r || x.id !== r.id) (x.hs_region_ids || []).forEach((h) => used.set(h, x.name)); });
    const subsOf = (ids) => (E.subs || []).filter((x) => ids.includes(x.region_id)).map((x) => x.name);
    openModal(`<h2 style="margin-top:0">${r ? 'Edit e-bike region' : 'Add e-bike region'}</h2><form id="eb-rf">
      <div class="eb-two"><div class="form-row"><label>Name</label><input id="eb-rn" value="${esc(r ? r.name : '')}" required placeholder="e.g. Lahore"></div>
        <div class="form-row"><label>Used for</label><select id="eb-ru"><option value="home_sampling" ${r && r.use_for === 'home_sampling' ? 'selected' : ''}>Home Sampling (riders)</option><option value="courier" ${r && r.use_for === 'courier' ? 'selected' : ''}>Courier</option><option value="all" ${!r || r.use_for === 'all' ? 'selected' : ''}>Both</option><option value="other" ${r && r.use_for === 'other' ? 'selected' : ''}>Other</option></select></div></div>
      <div class="form-row"><label>Home Sampling regions inside it (their riders count here)</label><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;max-height:180px;overflow:auto;border:1px solid #e3e7f2;border-radius:10px;padding:8px">
        ${regAll().filter((x) => x.active !== false || (r && (r.hs_region_ids || []).includes(x.id))).map((x) => `<label style="display:flex;gap:6px;align-items:center;font-size:13px;font-weight:500"><input type="checkbox" name="eb-rh" value="${x.id}" ${r && (r.hs_region_ids || []).includes(x.id) ? 'checked' : ''} style="width:auto;height:auto"> ${esc(x.name)}${used.has(x.id) ? ` <span class="eb-sub">(in ${esc(used.get(x.id))})</span>` : ''}</label>`).join('')}</div></div>
      <div class="form-row"><label>Cities / sub-areas — one per line (the sub-regions of the ticked Home Sampling regions are added by themselves)</label><textarea id="eb-rc" rows="4" placeholder="Lahore&#10;Raiwind">${esc((r ? r.cities || [] : []).join('\n'))}</textarea>
        <div class="eb-sub" id="eb-rcs"></div></div>
      <div class="eb-two"><div class="form-row"><label>Couriers working here (total)</label><input type="number" min="0" id="eb-rt" value="${esc(r && r.couriers_total != null ? r.couriers_total : '')}"></div>
        <div class="form-row"><label>Order in lists</label><input type="number" id="eb-ro" value="${esc(r ? r.sort : 100)}"></div></div>
      ${r ? `<div class="form-row"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="eb-ra" ${r.active !== false ? 'checked' : ''} style="width:auto;height:auto"> In use</label></div>` : ''}
      <button class="btn-primary" type="submit">Save</button></form>`);
    const show = () => { const ids = [...document.querySelectorAll('input[name=eb-rh]:checked')].map((x) => x.value); const sb2 = subsOf(ids); document.getElementById('eb-rcs').textContent = sb2.length ? 'Also included: ' + sb2.join(', ') : ''; };
    document.querySelectorAll('input[name=eb-rh]').forEach((x) => { x.onchange = show; }); show();
    document.getElementById('eb-rf').onsubmit = async (ev) => {
      ev.preventDefault();
      const p = { name: document.getElementById('eb-rn').value.trim(), use_for: document.getElementById('eb-ru').value, hs_region_ids: [...document.querySelectorAll('input[name=eb-rh]:checked')].map((x) => x.value),
        cities: [...new Set(document.getElementById('eb-rc').value.split(/[\n,]/).map((x) => x.trim()).filter(Boolean))], couriers_total: document.getElementById('eb-rt').value === '' ? null : +document.getElementById('eb-rt').value, sort: +document.getElementById('eb-ro').value || 100 };
      if (r) p.active = document.getElementById('eb-ra').checked;
      const res = r ? await sb.from('ebike_regions').update(p).eq('id', r.id) : await sb.from('ebike_regions').insert(p);
      if (res.error) { toast(/unique|duplicate/i.test(res.error.message || '') ? 'A region with this name already exists' : err(res.error)); return; }
      closeModal(); toast('Saved'); await load(true); pageAccess();
    };
  }
  // ---------------------------------------------------------------- fuel rate for Savings: from Fuel Trends, or typed per month
  async function rateCard(box, setSave) {
    const fr = (E.d.set.fuel_rate || {}); const mo = fr.months || {};
    const rates = await fuelRates();
    const months = []; for (let i = 0; i < 12; i++) months.push(ymAdd(thisYm(), -i));
    Object.keys(mo).forEach((m) => { if (!months.includes(m)) months.push(m); }); months.sort().reverse();
    const tr = (use, m) => { const o = rates[use === 'courier' ? 'courier' : 'home_sampling'][m]; return o && o.km ? o.amount / o.km : null; };
    const v = (x) => (x == null || x === '' ? '' : x);
    box.innerHTML = `<h3>Fuel rate for “Savings” (Rs per km)</h3>
      <form id="eb-frf"><div class="eb-seg" style="margin-bottom:10px"><label><input type="radio" name="eb-fm" value="trends" ${fr.mode !== 'manual' ? 'checked' : ''}> From Fuel Trends</label><label><input type="radio" name="eb-fm" value="manual" ${fr.mode === 'manual' ? 'checked' : ''}> Typed rate per month</label></div>
      <p class="eb-sub" style="margin:0 0 8px">Typed rate: each month uses its own row. An empty month uses the nearest earlier month, then the default row. The Fuel Trends rate of each month is shown for comparison.</p>
      <div class="eb-tw free" style="max-height:340px;overflow:auto"><table class="eb-t"><thead><tr><th>Month</th><th class="n">Home Sampling</th><th class="n">Courier</th><th class="n">Other</th><th class="n">Fuel Trends · HS</th><th class="n">Fuel Trends · Courier</th></tr></thead><tbody>
        <tr><td><b>Default</b></td>${['home_sampling', 'courier', 'other'].map((u) => `<td class="n"><input type="number" step="0.01" min="0" data-d="${u}" value="${esc(v(fr[u]))}"></td>`).join('')}<td></td><td></td></tr>
        ${months.map((m) => `<tr><td>${ymLabel(m)}</td>${['home_sampling', 'courier', 'other'].map((u) => `<td class="n"><input type="number" step="0.01" min="0" data-m="${m}" data-u="${u}" value="${esc(v((mo[m] || {})[u]))}"></td>`).join('')}<td class="n eb-sub">${tr('home_sampling', m) != null ? n2(tr('home_sampling', m)) : '—'}</td><td class="n eb-sub">${tr('courier', m) != null ? n2(tr('courier', m)) : '—'}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="eb-acts" style="margin-top:10px"><button class="btn small" type="submit">Save</button><button class="btn outline small" type="button" id="eb-frcp">Fill empty months from Fuel Trends</button><button class="btn outline small" type="button" id="eb-frmo">+ Older month</button></div></form>`;
    box.querySelector('#eb-frcp').onclick = () => { box.querySelectorAll('input[data-m]').forEach((x) => { if (x.value === '' && x.dataset.u !== 'other') { const t = tr(x.dataset.u, x.dataset.m); if (t != null) x.value = (Math.round(t * 100) / 100).toString(); } }); toast('Filled — press Save'); };
    box.querySelector('#eb-frmo').onclick = () => { const m = prompt('Month (YYYY-MM), e.g. 2025-12'); if (!m || !/^\d{4}-\d{2}$/.test(m)) return; fr.months = Object.assign({}, mo, { [m]: (mo[m] || {}) }); E.d.set.fuel_rate = fr; rateCard(box, setSave); };
    box.querySelector('#eb-frf').onsubmit = async (ev) => {
      ev.preventDefault();
      const num = (x) => (x.value === '' ? null : +x.value);
      const out = { mode: box.querySelector('input[name=eb-fm]:checked').value, months: {} };
      box.querySelectorAll('input[data-d]').forEach((x) => { out[x.dataset.d] = num(x); });
      box.querySelectorAll('input[data-m]').forEach((x) => { const n = num(x); if (n == null) return; (out.months[x.dataset.m] = out.months[x.dataset.m] || {})[x.dataset.u] = n; });
      await setSave('fuel_rate', out); rateCard(box, setSave);
    };
  }
  function coForm(c) {
    openModal(`<h2 style="margin-top:0">${c ? 'Edit company' : 'Add company'}</h2><form id="eb-cf">
      <div class="eb-two"><div class="form-row"><label>Short code</label><input id="eb-cc" value="${esc(c ? c.code : '')}" required maxlength="8" placeholder="e.g. JBR"></div><div class="form-row"><label>Name</label><input id="eb-cn" value="${esc(c ? c.name : '')}" required></div></div>
      <div class="form-row"><label>Contact (person / phone)</label><input id="eb-cct" value="${esc(c ? c.contact || '' : '')}"></div>
      ${c ? `<div class="form-row"><label><input type="checkbox" id="eb-ca" ${c.active !== false ? 'checked' : ''} style="width:auto"> In use</label></div>` : ''}
      <p class="hint">JBR and ZYP show their logos. A new company shows its short code.</p><button class="btn-primary" type="submit">Save</button></form>`);
    document.getElementById('eb-cf').onsubmit = async (ev) => {
      ev.preventDefault();
      const p = { code: document.getElementById('eb-cc').value.trim().toUpperCase(), name: document.getElementById('eb-cn').value.trim(), contact: document.getElementById('eb-cct').value.trim() || null };
      if (c) p.active = document.getElementById('eb-ca').checked;
      const r = c ? await sb.from('ebike_companies').update(p).eq('id', c.id) : await sb.from('ebike_companies').insert(p);
      if (r.error) { toast(/unique|duplicate/i.test(r.error.message) ? 'This code is already used' : err(r.error)); return; }
      closeModal(); toast('Saved'); await load(true); pageAccess();
    };
  }
  function accForm(a, people, acc) {
    const d = E.d; const cs = cities(d);
    const has = new Set(acc.map((x) => x.user_id));
    const chk = (name, val, on, label) => `<label style="display:flex;gap:6px;align-items:center;font-size:13px;font-weight:500"><input type="checkbox" name="${name}" value="${esc(val)}" ${on ? 'checked' : ''} style="width:auto;height:auto"> ${esc(label)}</label>`;
    const grid = (html) => `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px;max-height:170px;overflow:auto;border:1px solid #e3e7f2;border-radius:10px;padding:8px">${html}</div>`;
    openModal(`<h2 style="margin-top:0">${a ? 'Change e-bike access' : 'Give e-bike access'}</h2><form id="eb-af">
      <div class="form-row"><label>Person</label>${a ? `<b>${esc((people.find((p) => p.id === a.user_id) || {}).name || '')}</b><input type="hidden" id="eb-au" value="${a.user_id}">` : `<select id="eb-au" required><option value="">— Select —</option>${people.filter((p) => !has.has(p.id)).map((p) => `<option value="${p.id}">${esc(p.name)} (${esc(p.emp || '—')}) · ${esc(ROLE_LABEL[p.role] || p.role || '')}</option>`).join('')}</select>`}</div>
      <div class="form-row"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="eb-am" ${a && a.can_manage ? 'checked' : ''} style="width:auto;height:auto"> Can manage (add bikes, issue, take back, repairs, bills) inside the scope below</label></div>
      <div class="form-row"><label style="display:flex;align-items:center;gap:8px">Pages — none ticked = all<button type="button" class="btn small outline" data-eball="eb-ap" style="margin-left:auto;height:26px;padding:0 10px;font-size:12px">☑ Select all</button></label>${grid(PAGES.map((p) => chk('eb-ap', p, a && (a.pages || []).includes(p), NAV_LABEL[p] || p)).join(''))}</div>
      <div class="form-row"><label style="display:flex;align-items:center;gap:8px">Regions — none ticked = all<button type="button" class="btn small outline" data-eball="eb-ar" style="margin-left:auto;height:26px;padding:0 10px;font-size:12px">☑ Select all</button></label>${grid((EBR.list.length ? ebrFor(null).map((r) => [r.id, r.name + (r.use_for !== 'all' ? ' · ' + (USE[r.use_for] || [''])[0] : '')]) : regAll().filter((r) => r.active !== false).map((r) => [r.id, r.name])).map(([id, n]) => chk('eb-ar', id, a && (a.region_ids || []).includes(id), n)).join(''))}</div>
      <div class="form-row"><label style="display:flex;align-items:center;gap:8px">Cities — none ticked = all<button type="button" class="btn small outline" data-eball="eb-ac" style="margin-left:auto;height:26px;padding:0 10px;font-size:12px">☑ Select all</button></label>${grid(cs.map((c) => chk('eb-ac', c, a && (a.cities || []).map(lc).includes(lc(c)), c)).join('') || '<span class="eb-sub">No cities yet.</span>')}</div>
      <div class="form-row"><label style="display:flex;align-items:center;gap:8px">Riders / couriers — none ticked = all<button type="button" class="btn small outline" data-eball="eb-auu" style="margin-left:auto;height:26px;padding:0 10px;font-size:12px">☑ Select all</button></label>${grid(Object.keys(USE).map((u) => chk('eb-auu', u, a && (a.uses || []).includes(u), USE[u][0])).join(''))}</div>
      <div class="form-row"><label>Note</label><input id="eb-an" value="${esc(a ? a.note || '' : '')}"></div>
      <button class="btn-primary" type="submit">Save</button></form>`);
    // v226: "Select all" per group (press again to clear)
    const allSync = () => document.querySelectorAll('[data-eball]').forEach((b) => { const bx = [...document.querySelectorAll(`input[name=${b.dataset.eball}]`)]; b.textContent = bx.length && bx.every((x) => x.checked) ? '☐ Clear all' : '☑ Select all'; });
    document.querySelectorAll('[data-eball]').forEach((b) => (b.onclick = () => { const bx = [...document.querySelectorAll(`input[name=${b.dataset.eball}]`)], on = !bx.every((x) => x.checked); bx.forEach((x) => { x.checked = on; }); allSync(); }));
    document.querySelectorAll('#eb-af input[type=checkbox]').forEach((x) => x.addEventListener('change', allSync)); allSync();
    document.getElementById('eb-af').onsubmit = async (ev) => {
      ev.preventDefault();
      const uid = document.getElementById('eb-au').value; if (!uid) { toast('Please select the person'); return; }
      const vals = (n) => [...document.querySelectorAll(`input[name=${n}]:checked`)].map((x) => x.value);
      const p = { user_id: uid, can_manage: document.getElementById('eb-am').checked, pages: vals('eb-ap'), region_ids: vals('eb-ar'), cities: vals('eb-ac'), uses: vals('eb-auu'), note: document.getElementById('eb-an').value.trim() || null, updated_by: state.user.id, updated_at: new Date().toISOString() };
      const { error } = await sb.from('ebike_access').upsert(p);
      if (error) { toast(err(error)); return; }
      closeModal(); toast('Saved — the person sees the change after signing in again'); pageAccess();
    };
  }

  // ---------------------------------------------------------------- CHARGING STATIONS (v187)
  const SST = { operational: ['Operational', 'g'], under_process: ['Under process (being set up)', 'n'], under_repair: ['Under repair', 'a'], not_working: ['Not working', 'r'], closed: ['Closed', 'x'] };
  const LOCT = ['Company (JBR / ZYP) station', 'Petrol pump', 'Shop / market', 'Hospital / clinic', 'Office / building', 'Other'];
  const S2 = { q: '', st: '', co: '', reg: '', pr: '', hs: null, near: null };
  async function pageStations() {
    const d = E.d; const main = document.getElementById('main-content');
    const top = document.getElementById('topbar-actions');
    const r = await sb.from('ebike_stations').select('*').order('name');
    if (r.error) { main.innerHTML = missing(r.error) ? SETUP.replace('migration_85', 'migration_86') : `<div class="empty-state">${esc(err(r.error))}</div>`; return; }
    const all = r.data || []; E.st = all;
    top.innerHTML = (isSuperAdmin() ? '<button class="btn outline" type="button" id="eb-sup">⬆ Upload Excel</button> ' : '') + (stEdit() ? '<button class="btn" type="button" id="eb-sadd">+ Add charging station</button>' : '');
    const ad = document.getElementById('eb-sadd'); if (ad) ad.onclick = () => stForm(null);
    const su = document.getElementById('eb-sup'); if (su) su.onclick = () => stUpload(all);
    const where = (x) => (x.in_premises ? 'Chughtai Lab — ' + (x.premises_name || 'premises') : [x.location_type, x.location_detail].filter(Boolean).join(' — ') || 'Outside');
    const q = lc(S2.q);
    // v236: HS region filter — riders / staff start on their own region(s); "📍 Nearest to me" sorts by distance
    const mine = (state.myRegionIds || []).filter(Boolean);
    if (S2.hs === null) S2.hs = !stEdit() && mine.length ? 'mine' : '';
    const ebHs = (x) => { const er = EBR.list.find((r) => r.id === x.eb_region_id); return er && Array.isArray(er.hs_region_ids) ? er.hs_region_ids : []; };
    const inHs = (x, ids) => (x.hs_region_id && ids.includes(x.hs_region_id)) || (!x.hs_region_id && ebHs(x).some((i) => ids.includes(i)));
    const dist = (x) => { if (!S2.near || x.lat == null || x.lng == null) return null; const R = 6371, rad = (v) => v * Math.PI / 180, dLa = rad(x.lat - S2.near.lat), dLo = rad(x.lng - S2.near.lng); const a = Math.sin(dLa / 2) ** 2 + Math.cos(rad(S2.near.lat)) * Math.cos(rad(x.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(a)); };
    const kmTxt = (x) => { const v = dist(x); return v == null ? '' : `<span class="st-dist">📍 ${v < 1 ? Math.round(v * 1000) + ' m' : v.toFixed(v < 10 ? 1 : 0) + ' km'} away</span>`; };
    let list = all.filter((x) => (!S2.near || true) && (S2.near || !S2.hs || (S2.hs === 'mine' ? inHs(x, mine) : inHs(x, [S2.hs]))) && (!S2.st || (S2.st === 'notop' ? x.status !== 'operational' : x.status === S2.st)) && (!S2.co || x.company_id === S2.co) && (!S2.reg || x.eb_region_id === S2.reg) && (!S2.pr || (S2.pr === 'in' ? x.in_premises : !x.in_premises))
      && (!q || [x.name, x.code, x.city, x.address, x.premises_name, x.location_detail, x.contact_name, x.contact_phone, ebName(x.eb_region_id), regName(x.hs_region_id)].some((y) => lc(y).includes(q))));
    if (S2.near) list = list.slice().sort((a, b) => { const da = dist(a), db = dist(b); return (da == null ? 1e9 : da) - (db == null ? 1e9 : db); });
    // v234: top cards — totals with batteries and slots, in / outside Chughtai Lab premises, operational / not
    const sumB = (L) => L.reduce((a, x) => a + (+x.batteries_total || 0), 0), sumS = (L) => L.reduce((a, x) => a + (+x.slots || 0), 0);
    const inL = all.filter((x) => x.in_premises), outL = all.filter((x) => !x.in_premises), opL = all.filter((x) => x.status === 'operational'), noL = all.filter((x) => x.status !== 'operational');
    const bs = (L) => `🔋 ${n0(sumB(L))} batteries · 🔌 ${n0(sumS(L))} slots`;
    const kk = (label, v, sub, key, cls) => `<div class="eb-k ${cls || ''} ${key && (S2.st === key || S2.pr === key) ? 'on' : ''}" data-sk="${key}"><small>${label}</small><b>${v}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
    const phoneE = (v) => { const d = String(v || '').replace(/\D/g, ''); if (!d) return ''; return d.length === 11 && d[0] === '0' ? '92' + d.slice(1) : d.length === 10 && d[0] === '3' ? '92' + d : d; };
    const callBtns = (x) => { const ph = phoneE(x.contact_phone); if (!ph) return '<span class="eb-sub">no number</span>'; return `<a class="btn small outline st-call" href="tel:+${ph}" title="Call">📞 Call</a><a class="btn small outline st-wa" href="https://wa.me/${ph}" target="_blank" rel="noopener" title="WhatsApp chat">💬 WhatsApp</a>`; };
    const place = (x) => [ebName(x.eb_region_id), regName(x.hs_region_id), x.city].filter(Boolean);
    const wide = window.innerWidth > 760 && stEdit();
    main.innerHTML = `
      ${!stEdit() && window.innerWidth <= 760 ? `<div class="st-rsum">⚡ <b>${n0(opL.length)}</b> of ${n0(all.length)} stations operational · 🔋 ${n0(sumB(opL))} batteries · 🔌 ${n0(sumS(opL))} slots</div>` : `<div class="eb-kpis">${kk('All charging stations', n0(all.length), bs(all), '', 'hero')}${kk('At Chughtai Lab premises', n0(inL.length), bs(inL), 'in', 'good')}${kk('At other places', n0(outL.length), bs(outL), 'out', '')}${kk('Operational', n0(opL.length), bs(opL), 'operational', 'good')}${kk('Not operational', n0(noL.length), noL.length ? 'set-up, repair, not working or closed' : 'none', 'notop', noL.length ? 'bad' : '')}</div>`}
      <div class="eb-bar"><input type="search" id="eb-sq" placeholder="Search code, site, region, city, POC…" value="${esc(S2.q)}">
        ${stEdit() ? `<select id="eb-sco"><option value="">All companies</option>${d.companies.map((x) => `<option value="${x.id}" ${S2.co === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        ${EBR.list.length ? `<select id="eb-sreg"><option value="">All regions</option>${ebrFor(null).map((x) => `<option value="${x.id}" ${S2.reg === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : ''}
        ` : ''}<select id="eb-sst" ${stEdit() ? '' : 'style="display:none"'}><option value="">Any status</option><option value="notop" ${S2.st === 'notop' ? 'selected' : ''}>Not operational (all)</option>${Object.keys(SST).map((k) => `<option value="${k}" ${S2.st === k ? 'selected' : ''}>${SST[k][0]}</option>`).join('')}</select>
        <select id="eb-shs" ${S2.near ? 'disabled title="Showing all regions, nearest first"' : ''}><option value="">All HS regions</option>${mine.length ? `<option value="mine" ${S2.hs === 'mine' ? 'selected' : ''}>My region${mine.length > 1 ? 's' : ''} (${esc(mine.map(regName).filter(Boolean).join(', '))})</option>` : ''}${regAll().map((r) => `<option value="${r.id}" ${S2.hs === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>
        <button class="btn small ${S2.near ? '' : 'outline'}" type="button" id="eb-snear">${S2.near ? '✓ Nearest first — clear' : '📍 Nearest to me'}</button>
        <select id="eb-spr" ${stEdit() ? '' : 'style="display:none"'}><option value="">In or outside premises</option><option value="in" ${S2.pr === 'in' ? 'selected' : ''}>In Chughtai Lab premises</option><option value="out" ${S2.pr === 'out' ? 'selected' : ''}>Other places</option></select>
        ${stEdit() ? '<button class="btn outline small" type="button" id="eb-sdl">⬇ Download Excel</button>' : ''}</div>
      ${wide ? `<div class="eb-tw"><table class="eb-t"><thead><tr><th>Code</th><th>Company</th><th>Region · HS region · City</th><th>Where</th><th>Map</th><th class="n">Batteries</th><th class="n">Slots</th><th>Status</th><th>POC</th><th></th></tr></thead>
      <tbody>${list.map((x) => { const co = d.coById.get(x.company_id); const pl = place(x); return `<tr><td><b>${esc(x.code || '—')}</b>${x.name && x.name !== x.code ? `<div class="eb-sub">${esc(x.name)}</div>` : ''}${kmTxt(x) ? '<div>' + kmTxt(x) + '</div>' : ''}</td>
        <td>${co ? logo(co, 22) : '—'}</td><td class="w">${esc(pl[0] || '—')}${pl.length > 1 ? `<div class="eb-sub">${esc(pl.slice(1).join(' · '))}</div>` : ''}</td>
        <td>${x.in_premises ? '<span class="eb-chip g">Chughtai Lab</span>' : '<span class="eb-chip a">Other place</span>'}${x.in_premises && x.premises_name ? `<div class="eb-sub">${esc(x.premises_name)}</div>` : ''}</td>
        <td>${x.lat != null && x.lng != null ? `<a href="https://www.google.com/maps?q=${x.lat},${x.lng}" target="_blank" rel="noopener" class="btn small outline">📍 Map</a>` : '—'}</td>
        <td class="n">${x.batteries_total != null ? n0(x.batteries_total) : '—'}</td><td class="n">${x.slots != null ? n0(x.slots) : '—'}</td>
        <td>${chip(SST, x.status)}</td><td class="w"><b>${esc(x.contact_name || '—')}</b><div class="eb-sub">${esc(x.contact_phone || '')}</div><div class="st-cb">${callBtns(x)}</div></td>
        <td class="acts"><button class="btn small outline" type="button" data-se="${x.id}">✎ Edit</button><button class="btn small outline" type="button" data-sl="${x.id}" title="History">🕘</button>${isSuperAdmin() ? `<button class="btn small outline" type="button" data-sd="${x.id}" title="Delete">✕</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="10" class="hint" style="padding:18px">${all.length ? 'No station matches these filters.' : 'No charging stations yet. Use “+ Add charging station”.'}</td></tr>`}</tbody></table></div>`
      : `<div class="st-cards">${list.map((x) => { const co = d.coById.get(x.company_id); const pl = place(x); return `<div class="st-card">
          <div class="st-h"><div><b>${esc(x.code || '—')}</b>${x.name && x.name !== x.code ? ` <span class="eb-sub">${esc(x.name)}</span>` : ''}${kmTxt(x) ? '<br>' + kmTxt(x) : ''}</div>${co ? logo(co, 20) : ''}</div>
          <div class="st-l">📍 ${esc(pl.join(' · ') || '—')} · ${x.in_premises ? `<span class="eb-chip g">Chughtai Lab${x.premises_name ? ' — ' + esc(x.premises_name) : ''}</span>` : '<span class="eb-chip a">Other place</span>'}</div>
          <div class="st-l">${chip(SST, x.status)} · 🔋 ${x.batteries_total != null ? n0(x.batteries_total) : '—'} batteries · 🔌 ${x.slots != null ? n0(x.slots) : '—'} slots</div>
          <div class="st-l">👤 <b>${esc(x.contact_name || 'No POC')}</b>${x.contact_phone ? ' · ' + esc(x.contact_phone) : ''}</div>
          <div class="st-cb">${callBtns(x)}${x.lat != null && x.lng != null ? `<a href="https://www.google.com/maps?q=${x.lat},${x.lng}" target="_blank" rel="noopener" class="btn small outline">🗺 Map</a>` : ''}${stEdit() ? `<button class="btn small outline" type="button" data-se="${x.id}">✎ Edit</button>` : ''}</div></div>`; }).join('') || `<div class="hint" style="padding:18px">${all.length ? 'No station matches these filters.' : 'No charging stations yet.'}</div>`}</div>`}`;
    const redo = () => pageStations();
    const on = (id, k) => { const el = document.getElementById(id); if (el) el.onchange = () => { S2[k] = el.value; redo(); }; };
    on('eb-sco', 'co'); on('eb-sreg', 'reg'); on('eb-sst', 'st'); on('eb-spr', 'pr'); on('eb-shs', 'hs');
    const nb = document.getElementById('eb-snear');
    if (nb) nb.onclick = () => {
      if (S2.near) { S2.near = null; redo(); return; }
      if (!navigator.geolocation) { toast('This phone cannot share its location.'); return; }
      nb.disabled = true; nb.textContent = 'Finding you…';
      navigator.geolocation.getCurrentPosition((pos) => { S2.near = { lat: pos.coords.latitude, lng: pos.coords.longitude }; redo(); },
        (e) => { nb.disabled = false; nb.textContent = '📍 Nearest to me'; toast(e && e.code === 1 ? 'Please allow location for FieldHub (phone Settings → Apps → FieldHub → Location), then try again.' : 'Could not find your location — turn on GPS and try again.'); },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    };
    const sq = document.getElementById('eb-sq'); sq.oninput = () => { S2.q = sq.value; clearTimeout(E.sqt); E.sqt = setTimeout(async () => { await redo(); const n = document.getElementById('eb-sq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); };
    main.querySelectorAll('.eb-k[data-sk]').forEach((x) => { x.style.cursor = 'pointer'; x.onclick = () => { const k = x.dataset.sk; if (!k) { S2.st = ''; S2.pr = ''; } else if (k === 'in' || k === 'out') S2.pr = S2.pr === k ? '' : k; else S2.st = S2.st === k ? '' : k; redo(); }; });
    main.querySelectorAll('[data-se]').forEach((x) => { x.onclick = () => stForm(all.find((y) => y.id === x.dataset.se)); });
    main.querySelectorAll('[data-sv]').forEach((x) => { x.onclick = () => stForm(all.find((y) => y.id === x.dataset.sv), true); });
    main.querySelectorAll('[data-sl]').forEach((x) => { x.onclick = () => stLog(all.find((y) => y.id === x.dataset.sl)); });
    main.querySelectorAll('[data-sd]').forEach((x) => { x.onclick = async () => { const st = all.find((y) => y.id === x.dataset.sd); if (!confirm(`Delete the charging station “${st.name}”? This cannot be undone (the log keeps a line).`)) return; const { error } = await sb.from('ebike_stations').delete().eq('id', st.id); if (error) { toast(err(error)); return; } toast('Deleted'); redo(); }; });
    const dlb = document.getElementById('eb-sdl'); if (dlb) dlb.onclick = async () => {
      try { await ensureXLSX(); const rows = list.map((x) => ({ Code: x.code || '', Site: x.name && x.name !== x.code ? x.name : '', Company: (d.coById.get(x.company_id) || {}).name || '', Region: ebName(x.eb_region_id), 'HS region': regName(x.hs_region_id), City: x.city || '', 'POC name': x.contact_name || '', 'POC number': x.contact_phone || '', Address: x.address || '', Latitude: x.lat ?? '', Longitude: x.lng ?? '', 'In Chughtai Lab premises': x.in_premises ? 'Yes' : 'No', Premises: x.premises_name || '', 'Location type': x.location_type || '', 'Location detail': x.location_detail || '', Status: (SST[x.status] || [x.status])[0], 'Batteries total': x.batteries_total ?? '', 'Batteries charged': x.batteries_charged ?? '', Slots: x.slots ?? '', Chargers: x.chargers ?? '', 'Power (kW)': x.power_kw ?? '', Hours: x.hours || '', Installed: x.installed_date || '', 'Last check': x.last_check || '', 'Monthly rent': x.monthly_rent ?? '', 'Electricity paid by': x.electricity_by || '', Remarks: x.remarks || '' }));
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.length ? rows : [{ Site: 'No stations' }]), 'Charging stations'); XLSX.writeFile(wb, 'e-bike-charging-stations-' + today() + '.xlsx'); } catch (e) { toast(String(e.message || e)); }
    };
  }
  // v217: Super Admin — add / update many charging stations from Excel. Same columns as "Download Excel", so: download, edit, upload back.
  // Matched by Code first, then by Site name (+ company). Nothing is ever deleted. The file itself is not stored.
  const ST_COLS = ['Code', 'Site', 'Company', 'Region', 'HS region', 'City', 'POC name', 'POC number', 'Address', 'Latitude', 'Longitude', 'In Chughtai Lab premises', 'Premises', 'Location type', 'Location detail', 'Status', 'Batteries total', 'Batteries charged', 'Slots', 'Chargers', 'Power (kW)', 'Hours', 'Installed', 'Last check', 'Monthly rent', 'Electricity paid by', 'Remarks'];
  const ST_LAB = { name: 'Site', code: 'Code', company_id: 'Company', eb_region_id: 'Region', hs_region_id: 'HS region', city: 'City', address: 'Address', lat: 'Latitude', lng: 'Longitude', in_premises: 'In premises', premises_name: 'Premises', location_type: 'Location type', location_detail: 'Location detail', status: 'Status', batteries_total: 'Batteries total', batteries_charged: 'Batteries charged', slots: 'Slots', chargers: 'Chargers', power_kw: 'Power', hours: 'Hours', contact_name: 'POC name', contact_phone: 'POC number', installed_date: 'Installed', last_check: 'Last check', monthly_rent: 'Monthly rent', electricity_by: 'Electricity paid by', remarks: 'Remarks' };
  function stUpload(all) {
    if (!isSuperAdmin()) { toast('Only the Super Admin can upload'); return; }
    const d = E.d;
    openModal(`<h2 style="margin-top:0">Upload charging stations (Excel)</h2>
      <p class="hint">One row per station, with the same columns as <b>Download Excel</b>. <b>Required for a new station: POC name and POC number.</b> Code is given automatically (CS-001 …) when left empty; Site name is optional. <b>HS region</b> = the Home Sampling region. Tip: press “⬇ Download Excel” first, edit it, then upload it back. A row whose <b>Code</b> (or Site name) already exists updates that station; any other row adds a new one. Nothing is deleted. The file itself is not stored.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0"><input type="file" id="su-f" accept=".xlsx,.xls,.csv"><button class="btn small outline" type="button" id="su-t">⬇ Blank template</button></div>
      <label class="fh-risk" style="display:flex;gap:8px;align-items:center;font-size:13px;margin:8px 0"><input type="checkbox" id="su-ov" checked> Update stations that already exist (blank cells in the file keep the old value)</label>
      <div id="su-p" class="hint"></div><button class="btn-primary" type="button" id="su-go" disabled>Save stations</button>`);
    const $ = (id) => document.getElementById(id);
    $('su-t').onclick = async () => {   // v235: short template — only the columns that matter (the upload still reads the other columns of "Download Excel")
      try {
        await ensureXLSX(); const wb = XLSX.utils.book_new();
        const cols = ['Code', 'Site', 'Company', 'Region', 'HS region', 'City', 'POC name', 'POC number', 'In Chughtai Lab premises', 'Premises', 'Status', 'Batteries total', 'Slots', 'Latitude', 'Longitude'];
        const ex = { Code: '', Site: 'Gulberg Collection Centre', Company: (d.companies[0] || {}).name || '', Region: (EBR.list[0] || {}).name || '', 'HS region': (regAll()[0] || {}).name || '', City: 'Lahore', 'POC name': 'Ali Raza', 'POC number': '03001234567', 'In Chughtai Lab premises': 'Yes', Premises: 'Chughtai Lab, Gulberg', Status: 'Operational', 'Batteries total': 10, Slots: 8, Latitude: '', Longitude: '' };
        const ws = XLSX.utils.json_to_sheet([ex], { header: cols }); ws['!cols'] = cols.map((c) => ({ wch: Math.max(12, c.length + 2) }));
        XLSX.utils.book_append_sheet(wb, ws, 'Charging stations');
        const names = [['Required', 'POC name, POC number. Code is given automatically when empty (CS-001 …). Site name is optional.'], [''], ['Companies'], ...d.companies.map((c) => [c.name]), [''], ['Region (e-bike regions)'], ...EBR.list.map((r) => [r.name]), [''], ['HS region (Home Sampling regions)'], ...regAll().map((r) => [r.name]), [''], ['Status'], ...Object.keys(SST).map((k) => [SST[k][0]]), [''], ['In Chughtai Lab premises'], ['Yes'], ['No']];
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(names), 'Names you can use');
        XLSX.writeFile(wb, 'charging-stations-template.xlsx');
      } catch (e) { toast(String(e.message || e)); }
    };
    let plan = [];
    const norm = (k) => lc(String(k).replace(/[^a-z0-9]+/gi, ' ').trim());
    const coByName = new Map(d.companies.map((c) => [lc(c.name), c.id])); d.companies.forEach((c) => { if (c.code) coByName.set(lc(c.code), c.id); const first = lc(c.name).split(' ')[0]; if (first && !coByName.has(first)) coByName.set(first, c.id); });
    const regByName = new Map(EBR.list.map((r) => [lc(r.name), r.id]));
    const hsByName = new Map(regAll().map((r) => [lc(r.name), r.id]));
    const stKey = (v) => { const t = lc(v); if (!t) return null; const k = Object.keys(SST).find((k) => k === t.replace(/\s+/g, '_') || lc(SST[k][0]) === t || lc(SST[k][0]).startsWith(t)); return k || null; };
    const yes = (v) => /^(y|yes|true|1|haan|ha)$/i.test(String(v).trim()); const no = (v) => /^(n|no|false|0)$/i.test(String(v).trim());
    const num = (v, f) => { if (v === '' || v == null) return undefined; const x = +String(v).replace(/[, ]/g, ''); return isNaN(x) ? f : x; };
    const dt = (v) => { if (v === '' || v == null) return undefined; if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`; const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(v).trim()); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; const m2 = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(String(v).trim()); return m2 ? `${m2[3]}-${m2[2].padStart(2, '0')}-${m2[1].padStart(2, '0')}` : null; };
    $('su-f').onchange = async () => {
      const f = $('su-f').files[0]; if (!f) return; let raw;
      try { await ensureXLSX(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true, raw: /\.csv$/i.test(f.name) }); raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' }); } catch (e) { toast('Could not read the file'); return; }   // CSV: dates stay as typed (day/month/year)
      const want = new Map(ST_COLS.map((c) => [norm(c), c])); want.set('site name', 'Site'); want.set('name', 'Site'); ['contact', 'contact person', 'contact name', 'poc', 'poc person'].forEach((k) => want.set(k, 'POC name')); ['phone', 'contact phone', 'contact number', 'poc phone', 'poc mobile', 'number', 'mobile'].forEach((k) => want.set(k, 'POC number')); ['hs', 'home sampling region', 'hs regions', 'region hs'].forEach((k) => want.set(k, 'HS region')); want.set('lat', 'Latitude'); want.set('lng', 'Longitude'); want.set('longitude', 'Longitude');
      const byCode = new Map(all.filter((x) => x.code).map((x) => [lc(x.code), x])), byName = new Map(all.map((x) => [lc(x.name) + '|' + (x.company_id || ''), x])), byName2 = new Map(all.map((x) => [lc(x.name), x]));
      plan = []; const warns = [], seen = new Set();
      raw.forEach((r0, i) => {
        const r = {}; Object.keys(r0).forEach((k) => { const c = want.get(norm(k)); if (c) r[c] = typeof r0[k] === 'string' ? r0[k].trim() : r0[k]; });
        const row = i + 2;
        if (!Object.values(r).some((v) => v !== '' && v != null)) return;
        const p = {}; const bad = [];
        const put = (k, v) => { if (v !== undefined) p[k] = v; };
        if (r.Site !== '' && r.Site != null) put('name', String(r.Site)); if (r.Code !== '' && r.Code != null) put('code', String(r.Code));
        r.Site = r.Site || r.Code || '(new)';
        if (r.Company) { const id = coByName.get(lc(r.Company)) || coByName.get(lc(String(r.Company)).split(' ')[0]); if (id) p.company_id = id; else bad.push(`company “${r.Company}” not found`); }
        if (r['HS region']) { const id = hsByName.get(lc(r['HS region'])); if (id) p.hs_region_id = id; else bad.push(`HS region “${r['HS region']}” not found`); }
        if (r.Region) { const id = regByName.get(lc(r.Region)); if (id) p.eb_region_id = id; else if (hsByName.get(lc(r.Region))) { p.hs_region_id = p.hs_region_id || hsByName.get(lc(r.Region)); const e = hsToEb(p.hs_region_id, null); if (e) p.eb_region_id = e.id; } else bad.push(`region “${r.Region}” not found`); }
        if (p.hs_region_id && !p.eb_region_id && !r.Region) { const e = hsToEb(p.hs_region_id, null); if (e) p.eb_region_id = e.id; }
        ['City', 'Address', 'Premises', 'Location type', 'Location detail', 'Hours', 'POC name', 'POC number', 'Electricity paid by', 'Remarks'].forEach((c) => { if (r[c] !== '' && r[c] != null) p[{ City: 'city', Address: 'address', Premises: 'premises_name', 'Location type': 'location_type', 'Location detail': 'location_detail', Hours: 'hours', 'POC name': 'contact_name', 'POC number': 'contact_phone', 'Electricity paid by': 'electricity_by', Remarks: 'remarks' }[c]] = String(r[c]); });
        if (p.contact_phone) { const dd = p.contact_phone.replace(/\D/g, ''); const loc = dd.length === 12 && dd.startsWith('92') ? '0' + dd.slice(2) : dd.length === 10 && dd[0] === '3' ? '0' + dd : dd; if (!/^0\d{9,10}$/.test(loc)) bad.push(`POC number “${p.contact_phone}” is not a phone number (e.g. 03001234567)`); else p.contact_phone = loc; }
        const ip = r['In Chughtai Lab premises']; if (ip !== '' && ip != null) { if (yes(ip)) p.in_premises = true; else if (no(ip)) p.in_premises = false; else bad.push('“In Chughtai Lab premises” must be Yes or No'); }
        if (r.Status !== '' && r.Status != null) { const k = stKey(r.Status); if (k) p.status = k; else bad.push(`status “${r.Status}” not known`); }
        [['Latitude', 'lat'], ['Longitude', 'lng'], ['Batteries total', 'batteries_total'], ['Batteries charged', 'batteries_charged'], ['Slots', 'slots'], ['Chargers', 'chargers'], ['Power (kW)', 'power_kw'], ['Monthly rent', 'monthly_rent']].forEach(([c, k]) => { const v = num(r[c], NaN); if (v === undefined) return; if (isNaN(v) || v < (k === 'lat' || k === 'lng' ? -180 : 0)) bad.push(`${c} must be a number`); else p[k] = v; });
        if (p.lat != null && (p.lat < -90 || p.lat > 90)) bad.push('Latitude out of range');
        [['Installed', 'installed_date'], ['Last check', 'last_check']].forEach(([c, k]) => { const v = dt(r[c]); if (v === undefined) return; if (!v) bad.push(`${c} is not a date (use 2026-12-01)`); else p[k] = v; });
        if (bad.length) { warns.push(`Row ${row} (${r.Site}): ${bad.join('; ')} — skipped`); return; }
        const key = lc(p.code || '') || (p.name ? lc(p.name) + '|' + (p.company_id || '') : 'row' + row);
        if (seen.has(key)) { warns.push(`Row ${row} (${r.Site}): same station twice in the file — later row skipped`); return; } seen.add(key);
        const old = (p.code && byCode.get(lc(p.code))) || (p.name ? byName.get(lc(p.name) + '|' + (p.company_id || '')) || (!p.company_id ? byName2.get(lc(p.name)) : null) : null) || null;
        if (!(p.contact_name || (old && old.contact_name)) || !(p.contact_phone || (old && old.contact_phone))) { warns.push(`Row ${row} (${r.Site}): POC name and POC number are required — skipped`); return; }
        const tb = p.batteries_total ?? (old && old.batteries_total), tc = p.batteries_charged ?? (old && old.batteries_charged);
        if (tb != null && tc != null && +tc > +tb) { warns.push(`Row ${row} (${r.Site}): charged batteries are more than the total — skipped`); return; }
        if (!old) { if (p.in_premises == null) p.in_premises = !!p.premises_name || !(p.location_type || p.location_detail); if (!p.status) p.status = 'operational'; }
        const ch = old ? Object.keys(p).filter((k) => String(old[k] ?? '') !== String(p[k] ?? '')) : Object.keys(p);
        plan.push({ row, old, p, ch });
      });
      const nNew = plan.filter((x) => !x.old).length, nUpd = plan.filter((x) => x.old && x.ch.length).length, nSame = plan.filter((x) => x.old && !x.ch.length).length;
      $('su-p').innerHTML = `<p><b>${raw.length}</b> row(s) read: <b>${nNew}</b> new station(s), <b>${nUpd}</b> to update${nSame ? `, ${nSame} already the same` : ''}${warns.length ? `, <b style="color:#b3261e">${warns.length} skipped</b>` : ''}.</p>
        ${nUpd ? `<div class="fh-risk-note hot">⚠ Review before saving — these existing stations will change: ${plan.filter((x) => x.old && x.ch.length).slice(0, 12).map((x) => `<b>${esc(x.old.code || x.old.name)}</b> (${esc(x.ch.map((k) => ST_LAB[k] || k).join(', '))})`).join('; ')}${nUpd > 12 ? ` … and ${nUpd - 12} more` : ''}</div>` : ''}
        ${warns.length ? `<details style="margin-top:6px" open><summary>Rows skipped (${warns.length})</summary><div style="max-height:160px;overflow:auto;font-size:12px">${warns.map((w) => esc(w)).join('<br>')}</div></details>` : ''}`;
      $('su-go').disabled = !(nNew || nUpd);
    };
    $('su-go').onclick = async () => {
      const ov = $('su-ov').checked, ins = plan.filter((x) => !x.old), upd = ov ? plan.filter((x) => x.old && x.ch.length) : [];
      if (!ins.length && !upd.length) { toast('Nothing to save' + (!ov ? ' — updating existing stations is switched off' : '')); return; }
      if (!confirm(`Add ${ins.length} new station(s)${upd.length ? ` and update ${upd.length} existing station(s)` : ''}?`)) return;
      $('su-go').disabled = true; let ok = 0; const fails = [];
      if (ins.length) { const r = await sb.from('ebike_stations').insert(ins.map((x) => x.p)); if (r.error) fails.push('New stations: ' + err(r.error)); else ok += ins.length; }
      for (const x of upd) { const pp = {}; x.ch.forEach((k) => { pp[k] = x.p[k]; }); const r = await sb.from('ebike_stations').update(pp).eq('id', x.old.id); if (r.error) fails.push(`${x.old.name}: ${err(r.error)}`); else ok++; }
      if (fails.length) { $('su-go').disabled = false; $('su-p').insertAdjacentHTML('beforeend', `<p style="color:#b3261e">${fails.map(esc).join('<br>')}</p>`); toast(`${ok} saved, ${fails.length} failed`); if (!ok) return; }
      else { closeModal(); toast(`${ok} station(s) saved`); }
      pageStations();
    };
  }
  function stForm(x, ro) {
    const d = E.d; const v = (k) => esc(x && x[k] != null ? x[k] : '');
    openModal(`<h2 style="margin-top:0">${ro ? 'Charging station' : x ? 'Edit charging station' : 'Add charging station'}</h2><form id="eb-stf"><fieldset ${ro ? 'disabled' : ''} style="border:0;padding:0;margin:0">
      <div class="eb-two"><div class="form-row"><label>POC name *</label><input id="st-cn" value="${v('contact_name')}" required placeholder="Person riders call"></div><div class="form-row"><label>POC number * (call / WhatsApp)</label><input id="st-cp" value="${v('contact_phone')}" required inputmode="tel" placeholder="03001234567"></div></div>
      <div class="eb-three"><div class="form-row"><label>Site name (optional)</label><input id="st-n" value="${x && x.name !== x.code ? v('name') : ''}" placeholder="e.g. Gulberg Collection Centre"></div><div class="form-row"><label>Station code</label><input id="st-c" value="${v('code')}" placeholder="Automatic (CS-001 …)"></div>
        <div class="form-row"><label>Company</label><select id="st-co"><option value="">—</option>${d.companies.map((c) => `<option value="${c.id}" ${x && x.company_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div></div>
      ${EBR.ok ? `<div class="eb-two"><div class="form-row"><label>Region</label><select id="st-pl-eb"></select></div><div class="form-row"><label>City / sub-area</label><select id="st-pl-cs"></select></div></div>` : `<div class="form-row"><label>City</label><input id="st-city" value="${v('city')}"></div>`}
      <div class="form-row"><label>HS region (Home Sampling)</label><select id="st-hs"><option value="">—</option>${regAll().filter((r) => r.active !== false || (x && x.hs_region_id === r.id)).map((r) => `<option value="${r.id}" ${x && x.hs_region_id === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></div>
      <div class="form-row"><label>Address</label><input id="st-a" value="${v('address')}"></div>
      <div class="form-row"><label>Location (coordinates)</label><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="st-lat" type="number" step="any" placeholder="Latitude e.g. 31.5204" value="${v('lat')}" style="flex:1 1 140px"><input id="st-lng" type="number" step="any" placeholder="Longitude e.g. 74.3587" value="${v('lng')}" style="flex:1 1 140px">
        ${ro ? '' : '<button class="btn small outline" type="button" id="st-gps">📍 Use my location</button>'}</div>
        ${ro ? '' : '<input id="st-paste" placeholder="…or paste a Google Maps link / “31.52, 74.35” here" style="margin-top:6px">'}</div>
      <div class="form-row"><label>Placed in Chughtai Lab premises?</label><div class="eb-seg"><label><input type="radio" name="st-in" value="1" ${!x || x.in_premises ? 'checked' : ''}> Yes</label><label><input type="radio" name="st-in" value="0" ${x && !x.in_premises ? 'checked' : ''}> No — somewhere else</label></div></div>
      <div id="st-yes" class="form-row"><label>Which lab / collection centre</label><input id="st-pn" value="${v('premises_name')}" placeholder="e.g. Chughtai Lab, Jail Road"></div>
      <div id="st-no" class="eb-two" style="display:none"><div class="form-row"><label>Type of place</label><select id="st-lt"><option value="">—</option>${LOCT.map((t) => `<option ${x && x.location_type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="form-row"><label>Where exactly</label><input id="st-ld" value="${v('location_detail')}" placeholder="e.g. Shell pump, Main Boulevard"></div></div>
      <div class="eb-three"><div class="form-row"><label>Status</label><select id="st-s">${Object.keys(SST).map((k) => `<option value="${k}" ${(x ? x.status : 'operational') === k ? 'selected' : ''}>${SST[k][0]}</option>`).join('')}</select></div>
        <div class="form-row"><label>Batteries (total)</label><input id="st-bt" type="number" min="0" value="${v('batteries_total')}"></div><div class="form-row"><label>Charging slots</label><input id="st-sl" type="number" min="0" value="${v('slots')}"></div></div>
      <details class="st-more"><summary>More details (optional)</summary>
      <div class="eb-three"><div class="form-row"><label>Batteries charged now</label><input id="st-bc" type="number" min="0" value="${v('batteries_charged')}"></div><div class="form-row"><label>Chargers</label><input id="st-ch" type="number" min="0" value="${v('chargers')}"></div><div class="form-row"><label>Power (kW)</label><input id="st-kw" type="number" min="0" step="any" value="${v('power_kw')}"></div></div>
      <div class="form-row"><label>Opening hours</label><input id="st-h" value="${v('hours')}" placeholder="e.g. 24 hours / 8am–10pm"></div>
      <div class="eb-three"><div class="form-row"><label>Installed on</label><input id="st-id" type="date" value="${v('installed_date')}"></div><div class="form-row"><label>Last checked on</label><input id="st-lc" type="date" value="${v('last_check')}"></div><div class="form-row"><label>Monthly rent (Rs)</label><input id="st-mr" type="number" min="0" value="${v('monthly_rent')}"></div></div>
      <div class="eb-two"><div class="form-row"><label>Electricity paid by</label><select id="st-eb"><option value="">—</option>${['Chughtai Lab', 'Company (JBR / ZYP)', 'Shared', 'Site owner'].map((t) => `<option ${x && x.electricity_by === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="form-row"><label>Remarks</label><input id="st-r" value="${v('remarks')}"></div></div>
      </details>
      </fieldset>${ro ? '' : '<button class="btn-primary" type="submit" id="st-go">Save</button>'}</form>`);
    const $ = (id) => document.getElementById(id);
    const inP = () => document.querySelector('input[name=st-in]:checked').value === '1';
    const sw = () => { $('st-yes').style.display = inP() ? '' : 'none'; $('st-no').style.display = inP() ? 'none' : ''; };
    document.querySelectorAll('input[name=st-in]').forEach((r) => { r.onchange = sw; }); sw();
    const pl = EBR.ok ? wirePlace('st-pl', () => null, x ? x.eb_region_id : '', x ? x.city : '') : null;
    if (ro) return;
    const ps = $('st-paste'); ps.oninput = () => { const m = /(-?\d{1,2}\.\d+)\s*[, ]\s*(-?\d{1,3}\.\d+)/.exec(ps.value.replace(/%2C/gi, ',')); if (m) { $('st-lat').value = (+m[1]).toFixed(6); $('st-lng').value = (+m[2]).toFixed(6); toast('Coordinates filled'); } };
    $('st-gps').onclick = () => { if (!navigator.geolocation) { toast('Location is not available on this device'); return; } navigator.geolocation.getCurrentPosition((p) => { $('st-lat').value = p.coords.latitude.toFixed(6); $('st-lng').value = p.coords.longitude.toFixed(6); }, () => toast('Could not get the location — allow location for this site')); };
    $('eb-stf').onsubmit = async (ev) => {
      ev.preventDefault();
      const t = (id) => ($(id).value || '').trim() || null, n = (id) => ($(id).value === '' ? null : +$(id).value);
      const lat = n('st-lat'), lng = n('st-lng');
      if ((lat != null && (lat < -90 || lat > 90)) || (lng != null && (lng < -180 || lng > 180))) { toast('Please check the coordinates'); return; }
      if (!t('st-cn') || !t('st-cp')) { toast('POC name and POC number are required'); return; }
      { const dd = t('st-cp').replace(/\D/g, ''); const loc = dd.length === 12 && dd.startsWith('92') ? '0' + dd.slice(2) : dd.length === 10 && dd[0] === '3' ? '0' + dd : dd; if (!/^0\d{9,10}$/.test(loc)) { toast('POC number should look like 03001234567'); return; } $('st-cp').value = loc; }
      const p = { name: t('st-n') || (x ? x.code : null), code: t('st-c'), hs_region_id: $('st-hs').value || null, company_id: $('st-co').value || null, address: t('st-a'), lat, lng, in_premises: inP(), premises_name: inP() ? t('st-pn') : null, location_type: inP() ? null : t('st-lt'), location_detail: inP() ? null : t('st-ld'),
        status: $('st-s').value, batteries_total: n('st-bt'), batteries_charged: n('st-bc'), slots: n('st-sl'), chargers: n('st-ch'), power_kw: n('st-kw'), hours: t('st-h'), contact_name: t('st-cn'), contact_phone: t('st-cp'), installed_date: $('st-id').value || null, last_check: $('st-lc').value || null, monthly_rent: n('st-mr'), electricity_by: $('st-eb').value || null, remarks: t('st-r') };
      if (pl) Object.assign(p, { eb_region_id: pl.get().eb_region_id, city: pl.get().city }); else p.city = t('st-city');
      if (p.batteries_charged != null && p.batteries_total != null && p.batteries_charged > p.batteries_total) { toast('Charged batteries cannot be more than the total'); return; }
      $('st-go').disabled = true;
      const r = x ? await sb.from('ebike_stations').update(p).eq('id', x.id) : await sb.from('ebike_stations').insert(p);
      $('st-go').disabled = false;
      if (r.error) { toast(/hs_region_id|null value in column "name"/i.test(r.error.message || '') ? 'Please run migration_115.sql in Supabase first (HS region and automatic code).' : err(r.error)); return; }
      closeModal(); toast('Saved'); pageStations();
    };
  }
  async function stLog(x) {
    openModal(`<h2 style="margin-top:0">History · ${esc(x.name)}</h2><div id="eb-slg">Loading…</div>`);
    const { data, error } = await sb.from('ebike_log').select('*').is('bike_id', null).like('action', 'station_%').order('at', { ascending: false }).limit(300);
    const box = document.getElementById('eb-slg'); if (!box) return;
    if (error) { box.innerHTML = `<p class="hint">${esc(err(error))}</p>`; return; }
    const mine = (data || []).filter((l) => (l.detail || {}).station === x.name || ((l.detail || {}).name && ((l.detail.name.old || l.detail.name) === x.name || l.detail.name.new === x.name)));
    const lab = { name: 'Site', status: 'Status', batteries_total: 'Batteries', batteries_charged: 'Charged', in_premises: 'In premises', premises_name: 'Premises', location_detail: 'Where', contact_name: 'POC name', contact_phone: 'POC number', last_check: 'Last check', lat: 'Latitude', lng: 'Longitude', slots: 'Slots', chargers: 'Chargers' };
    const val = (k, v) => (k === 'status' ? (SST[v] || [v])[0] : k === 'in_premises' ? (v ? 'Yes' : 'No') : v == null || v === '' ? '—' : String(v));
    box.innerHTML = `<div class="eb-log">${mine.map((l) => { const dd = l.detail || {}; const ch = Object.keys(dd).filter((k) => lab[k] && dd[k] && typeof dd[k] === 'object' && 'new' in dd[k]).map((k) => `${lab[k]}: ${esc(val(k, dd[k].old))} → ${esc(val(k, dd[k].new))}`).join(' · ');
      return `<div><small>${fdt(l.at)}<br>${esc(l.by_name || '')}</small><span>${l.action === 'station_added' ? 'Station added' : l.action === 'station_deleted' ? 'Station deleted' : (ch || 'Details changed')}</span></div>`; }).join('') || '<p class="hint">No changes logged yet.</p>'}</div>`;
  }

  // ---------------------------------------------------------------- MY E-BIKE
  async function pageMy() {
    const main = document.getElementById('main-content');
    await window.fhEbInit();
    if (!E.mine.length) { main.innerHTML = emptyState('No e-bike is issued to you.'); return; }
    const ids = E.mine.map((i) => i.bike_id);
    const [bk, co, fl] = await Promise.all([sb.from('ebikes').select('*').in('id', ids), sb.from('ebike_companies').select('*'), sb.from('ebike_faults').select('*').in('bike_id', ids).order('created_at', { ascending: false })]);
    if (bk.error) { main.innerHTML = missing(bk.error) ? SETUP : `<div class="empty-state">${esc(err(bk.error))}</div>`; return; }
    const coById = new Map((co.data || []).map((c) => [c.id, c]));
    E.d = E.d || { coById, bikeById: new Map(), issues: [], openIssue: new Map(), openFault: new Map(), bikes: [], companies: co.data || [], faults: [], bills: [], exps: [], set: {} };
    E.d.coById = coById;
    main.innerHTML = `<div class="eb-my">${(bk.data || []).map((b) => { const i = E.mine.find((x) => x.bike_id === b.id) || {}; const c = coById.get(b.company_id) || {}; const other = i.holder1_id === state.user.id ? i.holder2_name : i.holder1_name; const open = (fl.data || []).find((f) => f.bike_id === b.id && ['reported', 'at_ho', 'at_factory'].includes(f.status));
      return `<div class="eb-card"><div class="eb-co">${logo(c, 40)}<div><b style="font-size:18px">${esc(b.reg_no || '—')}</b><div class="eb-sub">${esc(c.name || '')} ${esc(b.model || '')}</div></div></div>
        <dl><dt>Engine no</dt><dd class="eb-mono">${esc(b.engine_no || '—')}</dd><dt>Chassis no</dt><dd class="eb-mono">${esc(b.chassis_no || '—')}</dd><dt>Battery no</dt><dd>${esc(b.battery_no || '—')}</dd><dt>With me since</dt><dd>${fd(i.issued_date)}</dd>${other ? `<dt>Shared with</dt><dd>${esc(other)}</dd>` : ''}</dl>
        ${open ? `<p class="eb-warn" style="margin:0 0 8px">⚠ Problem reported: ${esc(open.fault)} — ${esc(FST[open.status][0])}</p>` : `<button class="btn" type="button" data-rf="${b.id}">⚠ Report a problem</button>`}</div>`; }).join('')}</div>
      ${(fl.data || []).length ? `<div class="eb-card" style="margin-top:14px"><h3>My reports</h3><table class="eb-t"><thead><tr><th>Date</th><th>Problem</th><th>Status</th><th>Note</th></tr></thead><tbody>${fl.data.map((f) => `<tr><td>${fd(f.reported_date)}</td><td class="w">${esc(f.fault)}${f.detail ? `<div class="eb-sub">${esc(f.detail)}</div>` : ''}</td><td>${chip(FST, f.status)}</td><td class="w">${esc(f.outcome || '')}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
    main.querySelectorAll('[data-rf]').forEach((x) => { x.onclick = () => { const b = (bk.data || []).find((y) => y.id === x.dataset.rf); faultForm(b, true); }; });
  }
  // ---------------------------------------------------------------- v205: E-bike savings pop-up (opened from Fuel Trends)
  // The same numbers as the Savings page: each monthly bill's KM × fuel Rs per KM (Fuel Trends, or the typed rate) − the bill.
  const canSav = () => { try { return (window.ebNavViews() || []).includes('eb_savings'); } catch (_e) { return false; } };
  async function savingsPopup() {
    css();
    openModal('<div id="eb-sp"><div class="mono">Loading e-bike savings…</div></div>');
    const md = document.querySelector('#active-modal .modal'); if (md) { md.style.maxWidth = '1120px'; md.style.width = '96vw'; }
    const box = () => document.getElementById('eb-sp');
    let d, rates;
    try { d = await load(); rates = await fuelRates(); }
    catch (e) { if (box()) box().innerHTML = missing(e) ? SETUP : `<p class="hint">${esc(err(e))}</p>`; return; }
    const P = E.pop = E.pop || { use: '', per: '6' };
    const allYm = [...new Set(d.bills.map((r) => String(r.month).slice(0, 7)))].sort();
    const uses = Object.keys(USE).filter((u) => d.bills.some((r) => (d.bikeById.get(r.bike_id) || {}).use_for === u));
    const paint = async () => {
      const b = box(); if (!b) return;
      if (!allYm.length) { b.innerHTML = `<h2 style="margin-top:0">🔋 E-bike savings</h2><p class="hint">No e-bike bills yet. Add monthly bills (with KM) on the E-Bike Billing page to see savings.</p>`; return; }
      const last = allYm[allYm.length - 1];
      const from = P.per === 'all' ? allYm[0] : P.per === 'y' ? last.slice(0, 4) + '-01' : ymAdd(last, -5);
      const yms = allYm.filter((m) => m >= from && m <= last);
      const per = new Map(yms.map((m) => [m, { km: 0, bill: 0, fuel: 0, bikes: new Set() }])), grp = new Map();
      d.bills.forEach((r) => {
        const ym = String(r.month).slice(0, 7), x = per.get(ym), bk = d.bikeById.get(r.bike_id); if (!x || !bk || (P.use && bk.use_for !== P.use)) return;
        const km = +r.km || 0, bill = +r.amount || 0, fuel = km * rateFor(rates, bk.use_for, ym).rate;
        x.km += km; x.bill += bill; x.fuel += fuel; x.bikes.add(r.bike_id);
        let g = grp.get(bk.use_for); if (!g) grp.set(bk.use_for, g = { km: 0, bill: 0, fuel: 0 }); g.km += km; g.bill += bill; g.fuel += fuel;
      });
      const T = [...per.values()].reduce((a, x) => ({ km: a.km + x.km, bill: a.bill + x.bill, fuel: a.fuel + x.fuel }), { km: 0, bill: 0, fuel: 0 }), save = T.fuel - T.bill;
      const ch = (list, cur, at) => list.map(([k, l]) => `<button type="button" class="btn small ${cur === k ? '' : 'outline'}" data-${at}="${k}">${esc(l)}</button>`).join(' ');
      const cfg = d.set.fuel_rate || {};
      b.innerHTML = `<h2 style="margin-top:0">🔋 E-bike savings <span class="eb-sub" style="font-weight:400;font-size:13px">· ${ymLabel(yms[0])} – ${ymLabel(last)}</span></h2>
        <div class="eb-note">Same numbers as <b>E-Bike → Savings</b>: for each monthly bill, <b>e-bike cost</b> = the total bill (rent + over-mileage + repair) and <b>fuel cost</b> = all KM used × fuel Rs per KM, no maintenance added (${cfg.mode === 'manual' ? 'typed rates from E-Bike Access & Settings' : 'from Fuel Trends of the same month — Home Sampling bikes use Home Sampling, courier bikes the Courier categories'}). <b>Saving</b> = fuel cost − e-bike bill.</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0">${ch([['', 'Overall']].concat(uses.map((u) => [u, USE[u][0]])), P.use, 'spu')}<span style="width:14px"></span>${ch([['6', 'Last 6 months'], ['y', 'This year'], ['all', 'All months']], P.per, 'spp')}</div>
        <div class="eb-kpis"><div class="eb-k hero"><small>Saving</small><b>${rs(save)}</b><em>${pct(save, T.fuel)}% less than fuel bikes</em></div>
          <div class="eb-k"><small>KM on e-bikes</small><b>${n0(T.km)}</b><em>${(per.get(last) || { bikes: new Set() }).bikes.size} bikes billed in ${ymLabel(last)}</em></div>
          <div class="eb-k"><small>E-bike bills</small><b>${rs(T.bill)}</b><em>Rs ${n2(T.km ? T.bill / T.km : 0)} per km</em></div>
          <div class="eb-k"><small>Same KM on fuel bikes</small><b>${rs(T.fuel)}</b><em>Rs ${n2(T.km ? T.fuel / T.km : 0)} per km</em></div></div>
        <div id="eb-spc"></div>
        ${!P.use && grp.size > 1 ? `<div class="eb-tw free" style="margin-bottom:10px"><table class="eb-t"><thead><tr><th>Group</th><th class="n">KM</th><th class="n">E-bike bill</th><th class="n">Fuel cost (same KM)</th><th class="n">Saving</th><th class="n">Saving %</th></tr></thead><tbody>
          ${[...grp.entries()].map(([u, g]) => `<tr><td>${esc((USE[u] || [u])[0])}</td><td class="n">${n0(g.km)}</td><td class="n">${n0(g.bill)}</td><td class="n">${n0(g.fuel)}</td><td class="n ${g.fuel - g.bill >= 0 ? 'eb-good' : 'eb-bad'}">${n0(g.fuel - g.bill)}</td><td class="n">${pct(g.fuel - g.bill, g.fuel)}%</td></tr>`).join('')}</tbody></table></div>` : ''}
        <div class="eb-tw free" style="max-height:330px;overflow:auto"><table class="eb-t"><thead><tr><th>Month</th><th class="n">Bikes</th><th class="n">KM</th><th class="n">E-bike bill</th><th class="n">E-bike Rs/km</th><th class="n">Fuel Rs/km</th><th class="n">Fuel cost (same KM)</th><th class="n">Saving</th><th class="n">Saving %</th></tr></thead><tbody>
          ${yms.slice().reverse().map((m) => { const x = per.get(m); return `<tr><td>${ymLabel(m)}</td><td class="n">${x.bikes.size}</td><td class="n">${n0(x.km)}</td><td class="n">${n0(x.bill)}</td><td class="n">${x.km ? n2(x.bill / x.km) : '—'}</td><td class="n">${x.km ? n2(x.fuel / x.km) : '—'}</td><td class="n">${n0(x.fuel)}</td><td class="n ${x.fuel - x.bill >= 0 ? 'eb-good' : 'eb-bad'}">${n0(x.fuel - x.bill)}</td><td class="n">${pct(x.fuel - x.bill, x.fuel)}%</td></tr>`; }).join('')}
          <tr style="font-weight:700"><td>Total</td><td></td><td class="n">${n0(T.km)}</td><td class="n">${n0(T.bill)}</td><td class="n">${T.km ? n2(T.bill / T.km) : '—'}</td><td class="n">${T.km ? n2(T.fuel / T.km) : '—'}</td><td class="n">${n0(T.fuel)}</td><td class="n ${save >= 0 ? 'eb-good' : 'eb-bad'}">${n0(save)}</td><td class="n">${pct(save, T.fuel)}%</td></tr></tbody></table></div>
        <div class="eb-acts" style="margin-top:10px"><button class="btn outline small" type="button" id="eb-spx">⬇ Download Excel</button><button class="btn small" type="button" id="eb-spo">Open the E-Bike Savings page →</button></div>`;
      b.querySelectorAll('[data-spu]').forEach((x) => { x.onclick = () => { P.use = x.dataset.spu; paint(); }; });
      b.querySelectorAll('[data-spp]').forEach((x) => { x.onclick = () => { P.per = x.dataset.spp; paint(); }; });
      b.querySelector('#eb-spo').onclick = () => { closeModal(); navigateTo('eb_savings'); };
      b.querySelector('#eb-spx').onclick = async () => { try { await ensureXLSX(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(yms.map((m) => { const x = per.get(m); return { Month: ymLabel(m), Group: P.use ? USE[P.use][0] : 'Overall', Bikes: x.bikes.size, KM: Math.round(x.km), 'E-bike bill': Math.round(x.bill), 'E-bike Rs/km': x.km ? +(x.bill / x.km).toFixed(2) : '', 'Fuel Rs/km': x.km ? +(x.fuel / x.km).toFixed(2) : '', 'Fuel cost (same KM)': Math.round(x.fuel), Saving: Math.round(x.fuel - x.bill), 'Saving %': pct(x.fuel - x.bill, x.fuel) }; })), 'E-bike savings'); await fhSaveXlsx(wb, `e-bike-savings-${yms[0]}-to-${last}.xlsx`); } catch (e) { toast(String(e.message || e)); } };
      // two small graphs (the Fuel Trends graph engine is already loaded on that page)
      if (typeof ftRenderCharts === 'function' && typeof ftShortTicks === 'function') {
        const L = yms.map(ymLabel), TT = ftShortTicks(yms), xs = yms.map((m) => per.get(m)), sv = xs.map((x) => Math.round(x.fuel - x.bill)); let c = 0; const cum = sv.map((v) => (c += v));
        const dk = document.documentElement.classList.contains('fh-dark'), EB = dk ? '#8fa0ff' : '#1E2A6E', cmp = (n) => (typeof ftCompact === 'function' ? ftCompact(n) : n0(n));
        const ax = { type: 'category', tickvals: L, ticktext: TT, tickangle: 0, tickfont: { size: 9.5 }, showgrid: false, automargin: true, fixedrange: true };
        const ya = (r, extra) => Object.assign({ range: r, nticks: 5, gridcolor: dk ? '#262f62' : '#eef0f7', griddash: 'dot', zeroline: false, separatethousands: true, automargin: true, tickfont: { size: 9.5 }, fixedrange: true }, extra || {});
        const lg = { orientation: 'h', y: -0.3, x: 0, font: { size: 10.5 } };
        await ftRenderCharts(b.querySelector('#eb-spc'), [
          { id: 'ebsav-cost', title: 'Fuel bike vs e-bike — cost per month (Rs)', sub: 'same KM', accent: '#2e7d4f', h: 220,
            traces: [{ type: 'bar', name: 'Fuel bike (same KM)', x: L, y: xs.map((x) => Math.round(x.fuel)), marker: { color: '#e0a02a' }, text: xs.map((x) => cmp(x.fuel)), textposition: 'outside', textangle: 0, cliponaxis: false, textfont: { size: 9 }, hovertemplate: '%{x}<br>Fuel bike: <b>Rs %{y:,.0f}</b><extra></extra>' },
                     { type: 'bar', name: 'E-bike bill', x: L, y: xs.map((x) => Math.round(x.bill)), marker: { color: EB }, text: xs.map((x) => cmp(x.bill)), textposition: 'outside', textangle: 0, cliponaxis: false, textfont: { size: 9 }, hovertemplate: '%{x}<br>E-bike: <b>Rs %{y:,.0f}</b><extra></extra>' }],
            csv: yms.map((m, i) => ({ Month: L[i], 'Fuel bike (Rs)': Math.round(xs[i].fuel), 'E-bike bill (Rs)': Math.round(xs[i].bill) })),
            layout: { barmode: 'group', bargap: 0.3, uniformtext: { mode: false }, showlegend: true, legend: lg, hovermode: 'closest', margin: { l: 44, r: 8, t: 14, b: 50 }, xaxis: ax, yaxis: ya([0, Math.max(1, ...xs.map((x) => Math.max(x.fuel, x.bill))) * 1.25]) } },
          { id: 'ebsav-save', title: 'Saving per month and total so far (Rs)', sub: 'bars = month · line = running total', accent: '#2e7d4f', h: 220,
            traces: [{ type: 'bar', name: 'Saving', x: L, y: sv, marker: { color: sv.map((v) => (v >= 0 ? '#2e7d4f' : '#c0532f')) }, text: sv.map((v) => cmp(v)), textposition: 'outside', textangle: 0, cliponaxis: false, textfont: { size: 9 }, hovertemplate: '%{x}<br>Saving: <b>Rs %{y:,.0f}</b><extra></extra>' },
                     { type: 'scatter', mode: 'lines+markers', name: 'Total so far', x: L, y: cum, yaxis: 'y2', line: { color: '#d9962b', width: 2.4 }, marker: { color: '#d9962b', size: 6 }, hovertemplate: '%{x}<br>Total so far: <b>Rs %{y:,.0f}</b><extra></extra>' }],
            csv: yms.map((m, i) => ({ Month: L[i], 'Saving (Rs)': sv[i], 'Total so far (Rs)': cum[i] })),
            layout: { bargap: 0.4, uniformtext: { mode: false }, showlegend: true, legend: lg, hovermode: 'closest', margin: { l: 44, r: 44, t: 14, b: 50 }, xaxis: ax, yaxis: ya([Math.min(0, ...sv) * 1.3, Math.max(1, ...sv) * 1.3]), yaxis2: ya([Math.min(0, ...cum) * 1.2, Math.max(1, ...cum) * 1.2], { overlaying: 'y', side: 'right', showgrid: false }) } }]);
      }
    };
    await paint();
  }
  window.fhEbSavingsPopup = savingsPopup;
  // the button sits next to "Executive dashboard" on Fuel Trends (only for people who can see e-bike Savings)
  let ebT = 0;
  const addBtn = () => {
    ebT = 0;
    const st = document.querySelector('.fe-strip'); if (!st || st.querySelector('.eb-savbtn') || !canSav()) return;
    const x = document.createElement('button'); x.type = 'button'; x.className = 'fe-btn eb-savbtn'; x.textContent = '🔋 E-bike savings'; x.title = 'See how much the e-bikes save compared with fuel bikes';
    x.style.background = 'linear-gradient(160deg,#2f8a58,#1E7A4C)'; x.onclick = () => savingsPopup();
    const ex = st.querySelector('.fe-btn'); if (ex) { ex.after(x); x.style.marginLeft = '8px'; } else st.appendChild(x);
  };
  new MutationObserver(() => { if (!ebT) ebT = setTimeout(addBtn, 250); }).observe(document.body, { childList: true, subtree: true });
})();
