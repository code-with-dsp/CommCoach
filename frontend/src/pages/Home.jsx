import { Box, Button, Flex, Image, Text, Title, Group, FileInput, Loader, Modal, Input, Accordion, RingProgress, Stack, Container } from '@mantine/core'
import axios from 'axios';
import { useRef, useState } from 'react';
import { RadarChart } from '@mantine/charts';
import '@mantine/charts/styles.css';
import Header from '../components/Header';

const Home = ({ userId, onAssessmentComplete }) => {

  const [audioFile, setAudioFile] = useState(null);
  const [recordedBlob, setRecordedBlob] = useState(null);

  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [evaluatingModalOpened, setEvaluatingModalOpened] = useState(false);

  const [report, setReport] = useState(null);
  const [radardata, setRadardata] = useState(null)

  const [modalOpened, setModalOpened] = useState(false);
  const [reportModalOpened, setReportModalOpened] = useState(false);

  const [uploadModalOpened, setUploadModalOpened] = useState(false);
  const [recordError, setRecordError] = useState('');

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const [topic, setTopic] = useState("");

  // File upload handler
  const handleFileChange = (file) => {
    setAudioFile(file);
    setRecordedBlob(null);
    setReport(null);
  };

  // Open modal for upload
  const openUploadModal = () => {
    setUploadModalOpened(true);
    setReport(null);
    setRecordedBlob(null);
  };

  // Close upload modal
  const handleUploadModalClose = () => {
    setUploadModalOpened(false);
    setAudioFile(null);
  };

  // Open modal for recording
  const openRecordModal = () => {
    setModalOpened(true);
    setRecordError('');
    setReport(null);
    setAudioFile(null);
  };

  // Start/stop recording inside modal
  const handleRecordToggle = async () => {
    if (recording) {
      // Stop recording
      mediaRecorderRef.current.stop();
      setRecording(false);
    } else {
      setRecordError('');
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const mediaRecorder = new window.MediaRecorder(stream);
          mediaRecorderRef.current = mediaRecorder;
          chunksRef.current = [];
          mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunksRef.current.push(e.data);
          };
          mediaRecorder.onstop = () => {
            const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
            setRecordedBlob(blob);
            stream.getTracks().forEach(track => track.stop());
          };
          mediaRecorder.start();
          setRecording(true);
        } catch (err) {
          setRecordError('Could not access microphone.');
        }
      } else {
        setRecordError('Audio recording not supported in this browser.');
      }
    }
  };

  // Close modal and reset recording state
  const handleModalClose = () => {
    setModalOpened(false);
    setRecording(false);
    setRecordError('');
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };


  // Submit handler (mock API call) for upload
  const handleUploadSubmit = async () => {
    try {
      const formData = new FormData();
      formData.append('audio', audioFile);
      formData.append('topic', topic);
      setLoading(true)
      setEvaluatingModalOpened(true)
      setUploadModalOpened(false)
      const response = await axios.post('http://localhost:8000/evaluate', formData);
      console.log('Response:', response.data);
      setReport(response.data)
      const rdrdata = transformToRadarData(response.data)
      setRadardata(rdrdata)

      // Save assessment if userId is provided
      if (userId) {
        try {
          await axios.post('http://localhost:8000/api/assessment/save', {
            user_id: userId,
            topic: topic,
            result: response.data
          });
        } catch (saveErr) {
          console.error('Failed to save assessment:', saveErr);
        }
      }

      setLoading(false)
      setEvaluatingModalOpened(false)
      setReportModalOpened(true)

      return response.data;
    } catch (e) {
      console.error('Upload Error:', e);
      setLoading(false)
      setEvaluatingModalOpened(false)
      alert("something went wrong: " + e.message)
    }
  };

  // Submit handler (mock API call) for record
  const handleRecordSubmit = async () => {
    try {
      const formData = new FormData();
      const audioToSend = new File([recordedBlob], "recording.webm", { type: recordedBlob.type })
      formData.append('audio', audioToSend);
      formData.append('topic', topic);
      setLoading(true)
      setEvaluatingModalOpened(true)
      setModalOpened(false)
      const response = await axios.post('http://localhost:8000/evaluate', formData);
      console.log('Response:', response.data);
      setReport(response.data)
      const rdrdata = transformToRadarData(response.data)
      setRadardata(rdrdata)
      
      // Save assessment if userId is provided
      if (userId) {
        try {
          await axios.post('http://localhost:8000/api/assessment/save', {
            user_id: userId,
            topic: topic,
            result: response.data
          });
        } catch (saveErr) {
          console.error('Failed to save assessment:', saveErr);
        }
      }
      
      setLoading(false)
      setEvaluatingModalOpened(false)
      setReportModalOpened(true)
      
      // Call callback if provided
      if (onAssessmentComplete) {
        onAssessmentComplete();
      }
      
      return response.data;
    }
    catch (e) {
      console.error('Record Error:', e);
      setLoading(false)
      setEvaluatingModalOpened(false)
      alert("something went wrong: " + e.message)
    }
  }

  const transformToRadarData = (response) => {
    return Object.entries(response).map(([keys, value]) => ({
      subject: keys.replace(/_/g, ' '),
      score: value.score
    }))
  }

  return (
    <>
      <Flex direction={'column'} h={'calc(100dvh - 118px)'} justify={'space-between'} style={{ paddingTop: '0' }}>
        <Flex direction={'column'} flex={1} justify={'center'} align={'center'}>
          <Title ta={"center"} >Get instant Speech Feedback</Title>
          <Text ta={"center"} >Upload or record your speech and recieve an report showing a comprehensive report</Text>
          <Flex justify={'center'} align={'center'} gap={10}>
            <Button radius={'xl'} color='dark' variant='outline' onClick={openUploadModal}>Upload Audio</Button>
            <Button radius={'xl'} color='dark' onClick={openRecordModal}>Record Audio</Button>
          </Flex>
        </Flex>
        <Box>
        </Box>
      </Flex>

      {/* Upload Modal */}
      <Modal
        opened={uploadModalOpened}
        onClose={handleUploadModalClose}
        title="Upload audio file"
        centered
        radius={'lg'}
      >
        <Input.Wrapper mb={10} required label="Enter your topic">
          <Input value={topic} onChange={(event) => setTopic(event.currentTarget.value)} radius={'lg'} />
        </Input.Wrapper>
        <Group position="center" justify='space-between' direction="column" spacing="md">

          <FileInput
            accept="audio/*"
            value={audioFile}
            onChange={handleFileChange}
            placeholder="Choose audio file"
            radius={"lg"}
            variant='filled'
          />
          <Button
            color="dark"
            size="sm"
            radius={'xl'}
            onClick={handleUploadSubmit}
            disabled={!audioFile || loading || topic.length == 0}
            loading={loading}
          >
            {loading ? <Loader size="xs" color="white" /> : 'Submit'}
          </Button>
        </Group>
      </Modal>

      {/* Record Modal */}
      <Modal
        opened={modalOpened}
        onClose={handleModalClose}
        title="Record your speech"
        centered
        radius={'lg'}
      >
        <Input.Wrapper mb={10} required label="Enter your topic">
          <Input value={topic} onChange={(event) => setTopic(event.currentTarget.value)} radius={'lg'} />
        </Input.Wrapper>
        <Group position="center" justify='space-between' direction="column" spacing="md">

        </Group>
        <Group justify='end' position="center" direction="column" spacing="md">
          <Button size='xs' radius={'lg'} color={recording ? 'red' : 'blue'} onClick={handleRecordToggle}>
            {recording ? 'Stop Recording' : 'Start Recording'}
          </Button>
          {recording && <Text color="dimmed">Recording... Speak now.</Text>}
          {recordError && <Text color="red">{recordError}</Text>}
          {recordedBlob && !recording && (
            <audio controls src={URL.createObjectURL(recordedBlob)} style={{ width: '100%' }} />
          )}
          <Button
            radius={'xl'}
            color="dark"
            size="sm"
            onClick={handleRecordSubmit}
            disabled={!recordedBlob || recording || loading || topic.length == 0}
            loading={loading}
          >
            {loading ? <Loader size="xs" color="white" /> : 'Submit'}
          </Button>
        </Group>
      </Modal>

      {/* Evaluating Modal */}
      <Modal
        opened={evaluatingModalOpened}
        onClose={() => {}}
        title=""
        centered
        radius={'lg'}
        withCloseButton={false}
        closeOnEscape={false}
        closeOnClickOutside={false}
      >
        <Flex direction="column" align="center" gap={20} p={30}>
          <Loader type="bars" size={20} color="#000000ff" />
          <Stack gap="xs" align="center">
            <Title order={4} style={{ color: '#000000ff' }}>
              Evaluating Your Speech
            </Title>
            <Text size="sm" c="dimmed" ta="center">
              Our AI is analyzing your speech. This should take a few moments...
            </Text>
          </Stack>
          <Stack gap={4} align="center" w="100%">
            <div style={{
              height: 4,
              width: '100%',
              backgroundColor: '#e9ecef',
              borderRadius: 4,
              overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                width: '100%',
                background: 'linear-gradient(90deg, #000000ff 0%, #000000ff 100%)',
                borderRadius: 4,
                animation: 'slideInRight 2s ease-in-out infinite',
              }} />
            </div>
            <Text size="xs" c="dimmed">
              Processing audio...
            </Text>
          </Stack>
          <style>{`
            @keyframes slideInRight {
              0% { width: 0%; }
              50% { width: 100%; }
              100% { width: 0%; }
            }
          `}</style>
        </Flex>
      </Modal>

      {/* report modal */}
      <Modal
        opened={reportModalOpened}
        onClose={() => setReportModalOpened(false)}
        title="Your report"
        centered
        radius={'lg'}
        size={'lg'}
      >
        {report && (
          <>
            {/* Overall Communication Score with RingProgress */}
            <Flex justify="center" mb={30}>
              <Stack align="center">
                <RingProgress
                  sections={[{ value: report.Overall_Communication_Effectiveness.score, color: '#7c3aed' }]}
                  rootColor="#cfcfcfff"
                  label={
                    <div style={{ textAlign: 'center' }}>
                      <Text
                        style={{
                          fontSize: 32,
                          fontWeight: 700,
                          color: '#7c3aed',
                          margin: 0,
                        }}
                      >
                        {report.Overall_Communication_Effectiveness.score}
                      </Text>
                      <Text size="xs" c="dimmed" style={{ marginTop: 4 }}>
                        Overall Score
                      </Text>
                    </div>
                  }
                  size={140}
                  thickness={8}
                />
                <Text px={'xl'} size='sm'>{report.Overall_Communication_Effectiveness.feedback}</Text>
              </Stack>
            </Flex>

            {/* Skills Breakdown */}
            <Box mb={30}>
              <Title order={5} mb={15}>
                Skills Breakdown
              </Title>
              <Group grow>
                <Stack align="center" gap="xs">
                  <RingProgress
                    rootColor="#cfcfcfff"
                    sections={[{ value: report.Coherence.score, color: '#3b82f6' }]}
                    label={
                      <Text ta={'center'} style={{ fontSize: 18, fontWeight: 700, color: '#3b82f6' }}>
                        {report.Coherence.score}
                      </Text>
                    }
                    size={100}
                    thickness={6}
                  />
                  <Text size="sm" c="dimmed" ta="center">
                    Coherence
                  </Text>
                </Stack>
                <Stack align="center" gap="xs">
                  <RingProgress
                    rootColor="#cfcfcfff"
                    sections={[{ value: report.Fluency.score, color: '#f59e0b' }]}
                    label={
                      <Text ta={'center'} style={{ fontSize: 18, fontWeight: 700, color: '#f59e0b' }}>
                        {report.Fluency.score}
                      </Text>
                    }
                    size={100}
                    thickness={6}
                  />
                  <Text size="sm" c="dimmed" ta="center">
                    Fluency
                  </Text>
                </Stack>
                <Stack align="center" gap="xs">
                  <RingProgress
                    rootColor="#cfcfcfff"
                    sections={[{ value: report.Grammar.score, color: '#10b981' }]}
                    label={
                      <Text ta={'center'} style={{ fontSize: 18, fontWeight: 700, color: '#10b981' }}>
                        {report.Grammar.score}
                      </Text>
                    }
                    size={100}
                    thickness={6}
                  />
                  <Text size="sm" c="dimmed" ta="center">
                    Grammar
                  </Text>
                </Stack>
                <Stack align="center" gap="xs">
                  <RingProgress
                    rootColor="#cfcfcfff"
                    sections={[{ value: report.Vocabulary.score, color: '#ef4444' }]}
                    label={
                      <Text ta={'center'} style={{ fontSize: 18, fontWeight: 700, color: '#ef4444' }}>
                        {report.Vocabulary.score}
                      </Text>
                    }
                    size={100}
                    thickness={6}
                  />
                  <Text size="sm" c="dimmed" ta="center">
                    Vocabulary
                  </Text>
                </Stack>
              </Group>
            </Box>

            {/* Visualization */}
            <Box mb={30}>
              <Title order={5} mb={15}>
                Skill Analysis
              </Title>
              <RadarChart
                h={300}
                data={radardata}
                dataKey="subject"
                series={[{ name: 'score', color: '#7c3aed', strokeColor: '#7c3aed' }]}
              />
            </Box>

            {/* Detailed Feedback */}
            <Title order={5} mb={15}>
              Detailed Feedback
            </Title>
            <Accordion defaultValue={"Coherence"}>
              <Accordion.Item value={"Coherence"}>
                <Accordion.Control>
                  <Text fw={500}>Coherence</Text>
                  <Text size="sm" c="blue" ml={10}>
                    {report.Coherence.score}
                  </Text>
                </Accordion.Control>
                <Accordion.Panel>
                  <Text size="sm" >
                    {report.Coherence.feedback}
                  </Text>
                </Accordion.Panel>
              </Accordion.Item>

              <Accordion.Item value={"Fluency"}>
                <Accordion.Control>
                  <Text fw={500}>Fluency</Text>
                  <Text size="sm" c="orange" ml={10}>
                    {report.Fluency.score}
                  </Text>
                </Accordion.Control>
                <Accordion.Panel>
                  <Text size="sm" >
                    {report.Fluency.feedback}
                  </Text>
                </Accordion.Panel>
              </Accordion.Item>

              <Accordion.Item value={"Grammar"}>
                <Accordion.Control>
                  <Text fw={500}>Grammar</Text>
                  <Text size="sm" c="green" ml={10}>
                    {report.Grammar.score}
                  </Text>
                </Accordion.Control>
                <Accordion.Panel>
                  <Text size="sm" >
                    {report.Grammar.feedback}
                  </Text>
                </Accordion.Panel>
              </Accordion.Item>

              <Accordion.Item value={"Pronounciation Clarity"}>
                <Accordion.Control>
                  <Text fw={500}>Pronunciation Clarity</Text>
                  <Text size="sm" c="red" ml={10}>
                    {report.Pronounciation_Clarity.score}
                  </Text>
                </Accordion.Control>
                <Accordion.Panel>
                  <Text size="sm" >
                    {report.Pronounciation_Clarity.feedback}
                  </Text>
                </Accordion.Panel>
              </Accordion.Item>

              <Accordion.Item value={"Topic_Relevance"}>
                <Accordion.Control>
                  <Text fw={500}>Topic Relevance</Text>
                  <Text size="sm" c="violet" ml={10}>
                    {report.Topic_Relevance.score}
                  </Text>
                </Accordion.Control>
                <Accordion.Panel>
                  <Text size="sm" >
                    {report.Topic_Relevance.feedback}
                  </Text>
                </Accordion.Panel>
              </Accordion.Item>

              <Accordion.Item value={"Vocabulary"}>
                <Accordion.Control>
                  <Text fw={500}>Vocabulary</Text>
                  <Text size="sm" c="cyan" ml={10}>
                    {report.Vocabulary.score}
                  </Text>
                </Accordion.Control>
                <Accordion.Panel>
                  <Text size="sm" >
                    {report.Vocabulary.feedback}
                  </Text>
                </Accordion.Panel>
              </Accordion.Item>
            </Accordion>
          </>
        )}


      </Modal>

      {/* <Space h="md" />
        {report && (
            <Card shadow="sm" padding="lg" radius="md" withBorder mt="md">
                <Title order={4} mb="sm">Report</Title>
                <Text><b>Grammar:</b> {report.grammar.score}/10</Text>
                <Text size="sm" color="dimmed">{report.grammar.feedback}</Text>
                <Text mt="sm"><b>Fluency:</b> {report.fluency.score}/10</Text>
                <Text size="sm" color="dimmed">{report.fluency.feedback}</Text>
                <Text mt="sm"><b>Vocabulary:</b> {report.vocabulary.score}/10</Text>
                <Text size="sm" color="dimmed">{report.vocabulary.feedback}</Text>
            </Card>
        )} */}
    </>
  )
}

export default Home