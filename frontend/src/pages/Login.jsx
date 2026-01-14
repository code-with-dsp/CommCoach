import { Box, Button, Container, Input, Title, Text, Stack, Card, Alert } from '@mantine/core';
import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router';
import styles from './Auth.module.css';
import Header from '../components/Header';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post('http://localhost:8000/api/auth/login', {
        username,
        password
      });

      // Save user data to localStorage
      localStorage.setItem('user_id', response.data.user_id);
      localStorage.setItem('username', response.data.username);

      // Redirect to dashboard
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Header justlogo={true} />
      <div className={styles.authContainer}>
      <Container size="xs">
        <Card shadow="lg" p="xl" radius="lg" withBorder>
          <Stack gap="md">
            <div>
              <Title order={2} ta="center">Welcome Back</Title>
              <Text c="dimmed" ta="center" size="sm" mt="xs">
                Sign in to continue to your assessments
              </Text>
            </div>

            {error && <Alert color="red">{error}</Alert>}

            <form onSubmit={handleLogin}>
              <Stack gap="md">
                <Input
                radius={'xl'}

                  label="Username"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.currentTarget.value)}
                  required
                  disabled={loading}
                />

                <Input
                radius={'xl'}

                  label="Password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.currentTarget.value)}
                  required
                  disabled={loading}
                />

                <Button
                radius={'xl'}
                  fullWidth
                  type="submit"
                  loading={loading}
                  disabled={!username || !password}
                >
                  Login
                </Button>
              </Stack>
            </form>

            <Text size="sm" ta="center">
              Don't have an account?{' '}
              <Link to="/signup" style={{ color: '#1971c2', textDecoration: 'none', fontWeight: 'bold' }}>
                Sign up
              </Link>
            </Text>
          </Stack>
        </Card>
      </Container>
      </div>
    </Box>
  );
};

export default Login;
