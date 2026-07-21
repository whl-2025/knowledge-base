import { Card, Empty } from 'antd';

interface PlaceholderPageProps {
  title: string;
  description: string;
}

export default function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <Card title={title}>
      <Empty description={description} />
    </Card>
  );
}
