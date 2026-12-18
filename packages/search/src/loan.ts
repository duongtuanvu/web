export interface LoanInput {
 /** Initial loan amount in VND, after any down payment. */
 principal:number;
 /** Fixed nominal annual interest rate as a percent: 8.5 means 8.5%, not 0.085. */
 annualRate:number;
 /** Term in years. Fractional years are accepted only if the term represents whole months. */
 years:number;
}
export interface LoanEstimate {months:number;monthlyPayment:number;totalPayment:number;totalInterest:number;}
/** Fixed equal monthly installments, reducing balance, no fees/insurance.
 * Round each display figure to VND independently; never compound rounded installments. */
export function loanEstimate({principal,annualRate,years}:LoanInput):LoanEstimate {
 const rawMonths=years*12,months=Math.round(rawMonths);
 if (!Number.isSafeInteger(principal) || principal<0) throw new RangeError('Số tiền vay phải là số nguyên VND không âm.');
 if (!Number.isFinite(annualRate)||annualRate<0||annualRate>100) throw new RangeError('Lãi suất phải từ 0 đến 100%/năm.');
 if (!Number.isFinite(rawMonths)||Math.abs(rawMonths-months)>1e-8||months<1||months>1200) throw new RangeError('Thời hạn phải là số tháng nguyên từ 1 đến 1200.');
 const r=annualRate/1200;
 const payment=r===0 ? principal/months : principal * (r / -Math.expm1(-months * Math.log1p(r)));
 const gross=Math.max(principal,Math.round(payment*months));
 if(!Number.isSafeInteger(gross))throw new RangeError('Khoản thanh toán vượt giới hạn tính toán.');
 return {months,monthlyPayment:Math.round(payment),totalPayment:gross,totalInterest:gross-principal};
}
