import OrderTracker from "./_components/order-tracker";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function OrderTrackingPage({ params }: Props) {
  const { id } = await params;
  // another order starts with every trip shown again
  return <OrderTracker key={id} orderId={id} />;
}
