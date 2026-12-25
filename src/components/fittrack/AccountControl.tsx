import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Divider, IconButton, Menu, MenuItem } from '@mui/material';
import { LogIn, LogOut, UserRound } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { readyToSwitchAccount, WAITING_MESSAGE } from '@/lib/account';
import { useWorkout } from './WorkoutProvider';

/** Logs out safely: waiting workout changes are synced first and the previous person's data is dropped. */
export function useLogOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { notice } = useWorkout();
  return async () => {
    if (!(await readyToSwitchAccount())) { notice(WAITING_MESSAGE); return; }
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) { notice('Could not log out. Check your connection and try again.'); return; }
    notice('You are logged out.');
    void navigate({ to: '/', replace: true });
  };
}

/** Top-bar control: "Log in" for guests, an initial with the account menu once logged in. */
export function AccountControl() {
  const { account } = useWorkout();
  const logOut = useLogOut();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  if (!account) return <Button component={Link} to="/auth" className="account-button" variant="contained" size="small" aria-label="Log in or sign up"><LogIn size={16} /><span className="account-label">Log in</span></Button>;
  const shown = account.name || account.email;
  return <>
    <IconButton className="avatar" aria-label={`Account menu for ${shown}`} aria-haspopup="menu" onClick={(event: React.MouseEvent<HTMLElement>) => setAnchor(event.currentTarget)}>{shown.charAt(0).toUpperCase()}</IconButton>
    <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
      <li className="account-summary"><strong>{account.name || 'Your account'}</strong><span>{account.email}</span></li>
      <Divider component="li" />
      <MenuItem component={Link} to="/auth" className="more-item" onClick={() => setAnchor(null)}><UserRound size={18} />Account</MenuItem>
      <MenuItem className="more-item" onClick={() => { setAnchor(null); void logOut(); }}><LogOut size={18} />Log out</MenuItem>
    </Menu>
  </>;
}
