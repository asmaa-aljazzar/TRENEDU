export function hasConfirmedEnrollment(order, enrollment) {
  if (!enrollment || order.status !== "completed") return false;
  return enrollment.id === order.enrollment_id
    && enrollment.course_id === order.course_id
    && enrollment.order_id === order.id
    && ["active", "completed"].includes(enrollment.status)
    && !enrollment.revoked_at
    && enrollment.course?.status === "published"
    && !enrollment.course.deleted
    && Boolean(enrollment.course.slug);
}

export function checkoutOutcome(order, enrollment, cancelledReturn) {
  if (hasConfirmedEnrollment(order, enrollment)) {
    return { title: "You’re enrolled.", message: "Your course is ready to open." };
  }

  switch (order.status) {
    case "completed":
      return { title: "Payment received", message: "Course access has not been confirmed. Check again or contact support." };
    case "failed":
      return { title: "Payment failed", message: "The payment was unsuccessful. Return to the course when you’re ready to try again." };
    case "cancelled":
      return { title: "Checkout ended", message: "This payment session has expired or was cancelled." };
    case "refunded":
      return { title: "Payment refunded", message: "Laravel records this order as refunded." };
    default:
      return cancelledReturn
        ? { title: "Checkout closed", message: "The order is still pending. Check its status before trying again." }
        : { title: "Payment pending", message: "We’re waiting for payment confirmation. Check again in a moment." };
  }
}
