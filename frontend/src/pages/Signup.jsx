import { Box, Button, Container, Input, Title, Text, Stack, Card, Alert } from '@mantine/core';
import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router';
import styles from './Auth.module.css';
import Header from '../components/Header';

const Signup = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (username.length < 3) {
      setError('Username must be at least 3 characters');
      return;
    }

    setLoading(true);

    try {
      await axios.post('http://localhost:8000/api/auth/signup', {
        username,
        password
      });

      // Redirect to login
      navigate('/login', { state: { message: 'Account created successfully. Please login.' } });
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Header />
      <div className={styles.authContainer}>
      <Container size="xs">
        <Card shadow="md" p="xl" radius="md" withBorder>
          <Stack gap="md">
            <div>
              <Title order={2} ta="center">Create Account</Title>
              <Text c="dimmed" ta="center" size="sm" mt="xs">
                Sign up to start your assessment journey
              </Text>
            </div>

            {error && <Alert color="red">{error}</Alert>}

            <form onSubmit={handleSignup}>
              <Stack gap="md">
                <Input
                  label="Username"
                  placeholder="Choose a username"
                  value={username}
                  onChange={(e) => setUsername(e.currentTarget.value)}
                  required
                  disabled={loading}
                  minLength={3}
                />

                <Input
                  label="Create Password"
                  type="password"
                  placeholder="Enter a password"
                  value={password}
                  onChange={(e) => setPassword(e.currentTarget.value)}
                  required
                  disabled={loading}
                  minLength={6}
                />

                <Input
                  label="Confirm Password"
                  type="password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.currentTarget.value)}
                  required
                  disabled={loading}
                  minLength={6}
                />

                <Button
                  fullWidth
                  type="submit"
                  loading={loading}
                  disabled={!username || !password || !confirmPassword}
                >
                  Sign Up
                </Button>
              </Stack>
            </form>

            <Text size="sm" ta="center">
              Already have an account?{' '}
              <Link to="/login" style={{ color: '#1971c2', textDecoration: 'none', fontWeight: 'bold' }}>
                Login
              </Link>
            </Text>
          </Stack>
        </Card>
      </Container>
      </div>
    </Box>
  )
};

export default Signup;
