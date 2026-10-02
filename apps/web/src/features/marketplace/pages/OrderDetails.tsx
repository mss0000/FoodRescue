// TODO: single order detail + pickup instructions, once /marketplace/orders/mine exists.
import { useParams } from 'react-router-dom';

export default function OrderDetails() {
  const { id } = useParams();
  return <div><h1>Order {id}</h1></div>;
}
