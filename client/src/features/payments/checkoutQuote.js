export function isValidQuote(course) {
  return course.currency === "USD"
    && /^\d+\.\d{2}$/.test(course.price)
    && Number(course.price) >= 0.5
    && Number(course.price) <= 999999.99;
}

export function matchesQuote(order, course) {
  return order.course_id === course.id
    && order.amount === course.price
    && order.currency === course.currency;
}

export function stripeCheckoutUrl(value) {
  try {
    const url = new URL(value);
    return url.origin === "https://checkout.stripe.com" && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}
