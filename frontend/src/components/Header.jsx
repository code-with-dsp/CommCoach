import { Box, Container, Flex, Image, Group, Button, Title, Text, Stack } from '@mantine/core';
import { useNavigate } from 'react-router';

const Header = ({ showLogout = false, title, subtitle, showback = false, justlogo, onBack }) => {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('user_id');
        localStorage.removeItem('username');
        navigate('/login');
    };

    return (

        <Flex justify="space-between" direction={'column'} align="center" >
            <Group p={'sm'} style={{ backgroundColor: '#f8f9fa', borderBottom: '1px solid #d3d3d3' }} w={'100%'} justify='space-between'>
                <Image w={200} src={"/commcoach.svg"} alt="CommCoach" />
                <Image w={120} src={"/tcs.png"} alt="TCS" />
            </Group>
            {
                !justlogo && (
                    <Group p={'sm'} style={{ backgroundColor: '#f8f9fa', borderBottom: '1px solid #d3d3d3' }} w={'100%'} justify='space-between'>

                        {title && (
                            <Stack gap={0}>
                                <Title order={6}>{subtitle}</Title>
                            </Stack>
                        )}

                        <Group>


                            {
                                showback && (
                                    <Button radius={"xl"} variant="outline" color='dark' size='xs' onClick={() => { if (onBack) { onBack(); } else { navigate(-1); } }}  >
                                        Back to Dashboard
                                    </Button>
                                )
                            }
                            {showLogout && (
                                <Button radius={"xl"} variant="filled" size='xs' color='red' onClick={handleLogout}>
                                    Logout
                                </Button>
                            )}
                        </Group>
                    </Group>
                )
            }

        </Flex>

    );
};

export default Header;
