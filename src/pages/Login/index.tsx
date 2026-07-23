import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, message, Typography } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { loginApi } from '@/api/auth';
import { setToken, setUser } from '@/utils/auth';

const { Title } = Typography;

interface LoginForm {
  email: string;
  password: string;
}

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [form] = Form.useForm<LoginForm>();

  const handleLogin = async (values: LoginForm) => {
    // --- 邮箱校验（生产环境启用，测试阶段注释掉） ---
    // if (!validateEmail(values.email)) {
    //   message.error('请输入有效的邮箱地址');
    //   return;
    // }
    // if (!values.password || values.password.length < 6) {
    //   message.error('密码长度不能少于 6 位');
    //   return;
    // }

    setLoading(true);
    try {
      const res = await loginApi(values);
      if (res.code !== 0) {
        message.error(res.message || '登录失败');
        return;
      }
      setToken(res.data.token);
      setUser(JSON.stringify(res.data.user));
      message.success('登录成功');
      navigate('/knowledge-bases', { replace: true });
    } catch {
      message.error('登录请求失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <Card className="login-card" bordered={false}>
        <div className="login-logo">
          {/* <DatabaseOutlined style={{ fontSize: 48, color: '#1677ff' }} /> */}
          <Title level={3} style={{ margin: 0 }}>
            知识库管理系统
          </Title>
          {/* <Text type="secondary">文档上传 · OCR 解析 · 向量检索</Text> */}
        </div>

        <Form form={form} onFinish={handleLogin} size="large" autoComplete="off">
          <Form.Item
            name="email"
            rules={[{ required: true, message: '请输入邮箱' }]}
          >
            <Input prefix={<MailOutlined />} placeholder="邮箱地址" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              登 录
            </Button>
          </Form.Item>
        </Form>

        {/* <Text type="secondary" style={{ fontSize: 12 }}>
          测试模式：任意邮箱和密码均可登录
        </Text> */}
      </Card>
    </div>
  );
}
