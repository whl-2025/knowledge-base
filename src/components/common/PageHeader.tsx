import { Typography, Space } from 'antd';
import type { ReactNode } from 'react';

const { Title, Text } = Typography;

interface PageHeaderProps {
  title: string;
  description?: string;
  extra?: ReactNode;
}

export default function PageHeader({ title, description, extra }: PageHeaderProps) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 24,
        gap: 16,
        flexWrap: 'wrap',
      }}
    >
      <Space direction="vertical" size={4}>
        <Title level={4} style={{ margin: 0 }}>
          {title}
        </Title>
        {description ? <Text type="secondary">{description}</Text> : null}
      </Space>
      {extra}
    </div>
  );
}
