import { Box, Button, Container, Title, Text, Stack, Card, Group, RingProgress, Alert, Loader, Grid, Badge, ThemeIcon, Progress, Flex, Modal, Divider } from '@mantine/core';
import { ComposedChart as ReComposedChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router';
import Header from '../components/Header';
import Home from './Home';

const Dashboard = () => {
  const [username, setUsername] = useState('');
  const [userId, setUserId] = useState('');
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAssessment, setShowAssessment] = useState(false);
  // Modal for showing selected assessment details
  const [detailsModalOpened, setDetailsModalOpened] = useState(false);
  const [selectedAssessment, setSelectedAssessment] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const storedUserId = localStorage.getItem('user_id');
    const storedUsername = localStorage.getItem('username');

    if (!storedUserId) {
      navigate('/login');
      return;
    }

    setUserId(storedUserId);
    setUsername(storedUsername);
    fetchProgress(storedUserId);
  }, [navigate]);

  const fetchProgress = async (uid) => {
    try {
      setLoading(true);
      const response = await axios.get(`http://localhost:8000/api/assessment/progress/${uid}`);
      setProgress(response.data.progress);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load progress');
    } finally {
      setLoading(false);
    }
  };

  if (showAssessment) {
    return (
      <Box>
        <Header
          title="Dashboard"
          subtitle={`Welcome, ${username}`}
          showLogout={true}
          showback={true}
          onBack={() => setShowAssessment(false)}
        />

        <Home userId={userId} onAssessmentComplete={() => fetchProgress(userId)} />
      </Box>
    );
  }

  const calculateOverallScore = (assessments) => {
    if (!assessments || assessments.length === 0) return 0;

    const scores = assessments.map(assessment => {
      if (assessment.result && typeof assessment.result === 'object') {
        const values = Object.values(assessment.result)
          .filter(item => item && typeof item === 'object' && 'score' in item)
          .map(item => item.score);

        if (values.length === 0) return 0;
        return values.reduce((a, b) => a + b, 0) / values.length;
      }
      return 0;
    });

    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  };

  const getChartData = (assessments) => {
    if (!assessments) return [];

    const lastTwo = assessments.slice(0, 2);
    return lastTwo
      .reverse()
      .map((assessment) => {
        const date = new Date(assessment.created_at);
        // Determine the attempt number relative to the full list (newest = Attempt N)
        const origIndex = assessments.indexOf(assessment);
        const attemptNum = assessments.length - origIndex;
        const dataPoint = {
          date: `Attempt ${attemptNum}`
        };

        if (assessment.result && typeof assessment.result === 'object') {
          const result = assessment.result;
          
          // Map the parameters to the result
          if (result.Grammar) {
            dataPoint.Grammar = result.Grammar.score || 0;
          }
          if (result.Fluency) {
            dataPoint.Fluency = result.Fluency.score || 0;
          }
          if (result.Vocabulary) {
            dataPoint.Vocabulary = result.Vocabulary.score || 0;
          }
          if (result.Coherence) {
            dataPoint.Coherence = result.Coherence.score || 0;
          }
          if (result.Pronounciation_Clarity) {
            dataPoint['Pronounciation Clarity'] = result.Pronounciation_Clarity.score || 0;
          }
          if (result.Topic_Relevance) {
            dataPoint['Topic Relevance'] = result.Topic_Relevance.score || 0;
          }
        }

        return dataPoint;
      });
  };

  return (
    <Box>
      {/* Header */}
      <Header
        title="Dashboard"
        subtitle={`Welcome, ${username}`}
        showLogout={true}
      />

      {/* Content */}
      <Container size="xl" py="xl">
        <Stack gap="lg">
          {error && <Alert color="red">{error}</Alert>}

          {loading ? (
            <Box style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
              <Loader />
            </Box>
          ) : (
            <Stack gap="lg">
              {/* Top Stats Section */}


              {/* Progress + Side Content Layout */}
              {progress?.assessments && progress.assessments.length > 0 && (
                <Grid gutter="lg">
                  {/* Left: Chart (half width on md and up) */}
                  <Grid.Col span={{ base: 12, md: 6 }}>
                    <Card shadow="md" radius="lg" withBorder>
                      <Stack gap="md">
                        <Group justify='space-between'>
                          <Title order={3}>Score Progress Trend</Title>
                          <Button
                            size="xs"
                            onClick={() => setShowAssessment(true)}
                            radius={"xl"}
                            color='dark'
                          >
                            Start New Assessment
                          </Button>
                        </Group>
                        <div style={{ width: '100%', height: 330 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <ReComposedChart data={getChartData(progress.assessments)} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="30 30" />
                              <XAxis dataKey="date" />
                              <YAxis />
                              <Tooltip formatter={(value, name) => [value, name]} />
                              <Legend />

                              <Bar width={10} dataKey="Grammar" fill="#2563eb" />
                              <Bar dataKey="Fluency" fill="#ef4444" />
                              <Bar dataKey="Vocabulary" fill="#10b981" />
                              <Bar dataKey="Coherence" fill="#f59e0b" />
                              <Bar dataKey="Pronounciation Clarity" fill="#7c3aed" />
                              <Bar dataKey="Topic Relevance" fill="#06b6d4" />
                            </ReComposedChart>
                          </ResponsiveContainer>
                        </div>
                      </Stack>
                    </Card>
                  </Grid.Col>

                  {/* Right: Improvements and Recent Assessments stacked */}
                  <Grid.Col span={{ base: 12, md: 6 }}>
                    <Grid gutter="lg">
                      <Grid.Col span={{ base: 12, md: 12 }}>
                        <Card shadow="md" p="xl" radius="lg" withBorder>
                          <Stack gap="md">
                            <div>
                              <Title order={3}>Areas for Improvement</Title>
                              <Text size="sm" c="dimmed">Focus on these areas</Text>
                            </div>
                            {progress?.latest_assessment ? (
                              <Box>
                                {progress?.improvement_areas ? (
                                  <Stack gap="xs">
                                    {Array.isArray(progress.improvement_areas) ? (
                                      progress.improvement_areas.map((item, idx) => (
                                        <Group key={idx} gap="xs" align="flex-start">
                                          <Badge color="#667eea" size="lg" circle>✓</Badge>
                                          <Text size="sm">{item}</Text>
                                        </Group>
                                      ))
                                    ) : (
                                      <Group gap="xs" align="flex-start">
                                        <Badge color="#667eea" size="lg" circle>✓</Badge>
                                        <Text size="sm">{progress.improvement_areas}</Text>
                                      </Group>
                                    )}
                                  </Stack>
                                ) : null}
                                <Text c="dimmed" size="sm" style={{ marginTop: '1rem' }} fs="italic">
                                  {progress?.summary || 'Keep practicing to improve your speaking skills'}
                                </Text>
                              </Box>
                            ) : (
                              <Text c="dimmed" size="sm">
                                No assessments yet. Start your first assessment to get personalized feedback.
                              </Text>
                            )}
                          </Stack>
                        </Card>
                      </Grid.Col>

                      <Grid.Col span={{ base: 12, md: 12 }}>
                        <Card shadow="md" p="xl" radius="lg" withBorder>
                          <Stack gap="md">
                            <div>
                              <Title order={3}>Recent Assessments</Title>
                              <Text size="sm" c="dimmed">Your latest sessions</Text>
                            </div>
                            {progress?.assessments && progress.assessments.length > 0 ? (
                              <Stack gap="xs" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                {progress.assessments.slice(0, 5).map((assessment, idx) => {
                                  let overallScore = 0;
                                  if (assessment.result && typeof assessment.result === 'object') {
                                    const values = Object.values(assessment.result)
                                      .filter(item => item && typeof item === 'object' && 'score' in item)
                                      .map(item => item.score);

                                    if (values.length > 0) {
                                      overallScore = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
                                    }
                                  }

                                  return (
                                    <Group
                                      key={idx}
                                      justify="space-between"
                                      align="center"
                                      p="sm"
                                      onClick={() => { setSelectedAssessment(assessment); setDetailsModalOpened(true); }}
                                      style={{
                                        backgroundColor: '#f8f9fa',
                                        borderRadius: '8px',
                                        borderLeft: '4px solid #000000',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <div style={{ flex: 1 }}>
                                        <Text fw={500} size="sm">{assessment.topic}</Text>
                                        <Text size="xs" c="dimmed">
                                          {new Date(assessment.created_at).toLocaleDateString()}
                                        </Text>
                                      </div>
                                      <ThemeIcon
                                        color='dark'
                                        size="lg"
                                        radius="md"
                                      >
                                        <Text fw={700} size="sm" c="white">
                                          {overallScore}
                                        </Text>
                                      </ThemeIcon>
                                    </Group>
                                  );
                                })}
                              </Stack>
                            ) : (
                              <Text c="dimmed" size="sm">No assessments yet</Text>
                            )}
                          </Stack>
                        </Card>
                      </Grid.Col>
                    </Grid>
                  </Grid.Col>
                </Grid>
              )}
            </Stack>
          )}
        </Stack>
      </Container>

      {/* Assessment Details Modal */}
      <Modal
        opened={detailsModalOpened}
        onClose={() => setDetailsModalOpened(false)}
        title="Assessment Details"
        centered
        size="lg"
      >
        {selectedAssessment ? (
          <Stack gap="md">
            <Group position="apart" align="center">
              <Title order={4}>{selectedAssessment.topic}</Title>
              {/* compute overall score for selected assessment */}
              <RingProgress
                sections={[{ value: (() => {
                  const vals = selectedAssessment.result && typeof selectedAssessment.result === 'object' ? Object.values(selectedAssessment.result).filter(item => item && typeof item === 'object' && 'score' in item).map(item => item.score) : [];
                  return vals.length ? Math.round(vals.reduce((a,b)=>a+b,0)/vals.length) : 0;
                })(), color: '#7c3aed' } ]}
                rootColor="#cfcfcfff"
                label={<div style={{ textAlign: 'center' }}>
                  <Text style={{ fontSize: 20, fontWeight: 700, color: '#7c3aed', margin: 0 }}>
                    {(() => {
                      const vals = selectedAssessment.result && typeof selectedAssessment.result === 'object' ? Object.values(selectedAssessment.result).filter(item => item && typeof item === 'object' && 'score' in item).map(item => item.score) : [];
                      return vals.length ? Math.round(vals.reduce((a,b)=>a+b,0)/vals.length) : 0;
                    })()}
                  </Text>
                  <Text size="xs" c="dimmed" style={{ marginTop: 4 }}>Overall Score</Text>
                </div>}
                size={110}
                thickness={8}
              />
            </Group>

            <Text size="sm" c="dimmed">{new Date(selectedAssessment.created_at).toLocaleString()}</Text>
            <Divider />

            {/* Metrics breakdown */}
            {selectedAssessment.result && typeof selectedAssessment.result === 'object' ? (
              <Stack gap="md">
                {Object.entries(selectedAssessment.result).map(([key, val]) => (
                  <Box key={key}>
                    <Group position="apart" align="center">
                      <Text fw={600}>{key.replace(/_/g, ' ')}</Text>
                      <Text fw={700}>{val?.score ?? '-'}</Text>
                    </Group>
                    {val?.feedback && <Text size="sm" c="dimmed" style={{ marginTop: 6 }}>{val.feedback}</Text>}
                    <Progress value={val?.score ?? 0} size="xs" mt={6} />
                  </Box>
                ))}
              </Stack>
            ) : (
              <Text c="dimmed">No detailed results available.</Text>
            )}

            <Group position="right">
              <Button onClick={() => setDetailsModalOpened(false)} radius="lg">Close</Button>
            </Group>
          </Stack>
        ) : (
          <Text c="dimmed">No assessment selected.</Text>
        )}
      </Modal>
    </Box>
  );
};

export default Dashboard;
