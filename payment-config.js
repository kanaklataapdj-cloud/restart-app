/* ==========================================================================
   ReStart Payment Configuration (₹50 Compulsory Early-Exit Fee)
   Plug in your verified merchant UPI ID or Razorpay/Cashfree checkout link.
   NOTE: Automated verification requires a payment gateway + webhook backend.
   ========================================================================== */

window.RESTART_PAYMENT_CONFIG = {
  amountINR: 50,
  payeeLabel: "ReStart App — Early Exit Fee",
  upiId: "",              // Add merchant UPI ID here when ready
  gatewayCheckoutUrl: "", // Recommended: Razorpay / Cashfree Payment Page URL
};
