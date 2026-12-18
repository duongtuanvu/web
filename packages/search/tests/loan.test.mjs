import test from 'node:test';
import assert from 'node:assert/strict';
import {loanEstimate} from '../src/index.ts';
const l=(principal,annualRate,years)=>loanEstimate({principal,annualRate,years});
test('known twelve equal EMIs at 1% monthly on VND 120,000,000',()=>{
 const r=l(120000000,12,1);assert.equal(r.months,12);assert.equal(r.monthlyPayment,10661855);assert.equal(r.totalPayment,127942256);assert.equal(r.totalInterest,7942256);
});
test('zero interest is division, total before per-payment rounding',()=>assert.deepEqual(l(100000000,0,1),{months:12,monthlyPayment:8333333,totalPayment:100000000,totalInterest:0}));
test('zero borrowing incurs no repayment; six months is supported',()=>assert.deepEqual(l(0,8,.5),{months:6,monthlyPayment:0,totalPayment:0,totalInterest:0}));
test('stable near-zero rates',()=>assert.deepEqual(l(120000000,1e-12,1),l(120000000,0,1)));
test('cross check against amortizing outstanding balance, not simple interest on initial principal',()=>{
 const {months,monthlyPayment,totalInterest,totalPayment}=l(2200000000,8.7,20);
 let balance=2200000000;for(let i=0;i<months;i++)balance=balance*(1+0.087/12)-monthlyPayment;
 assert.ok(Math.abs(balance)<500);assert.equal(totalPayment-totalInterest,2200000000);assert.ok(totalInterest<2200000000*.087*20);
});
for(const [p,a,y] of [[NaN,0,1],[10,-1,1],[100,101,5],[100,2,0],[100,8,.1],[100,8,Infinity],[100,8,101],[-1,0,1],[1.5,0,1],[Number.MAX_SAFE_INTEGER,100,100]]){
 test('reject unsupported inputs '+[p,a,y],()=>assert.throws(()=>l(p,a,y),RangeError));
}
