// User login page with split artwork showcase, React Hook Form, Zod validation, and toast feedback.
import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn, Music } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { EventDoodles } from '../components/layout/EventDoodles';
import { Button, Input } from '../components/ui';
import { AUTH_ILLUSTRATION_IMAGE_URL } from '../config/theme';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { loginSchema, type LoginFormValues } from '../schemas/authSchemas';
import { getApiErrorMessage } from '../types/api';

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/events';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const loggedInUser = await login(values);
      toast.success(`Welcome back, ${loggedInUser.name}!`);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to sign in'));
    }
  };

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-gradient-to-br from-white via-slate-50 to-violet-50/50 px-4 py-10 sm:px-6">
      <EventDoodles variant="subtle" />

      <div className="relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xl md:grid-cols-12 animate-fade-in-up">
        <div className="relative hidden md:col-span-6 md:flex flex-col justify-between overflow-hidden bg-[#dcd7ce]">
          <img
            src={AUTH_ILLUSTRATION_IMAGE_URL}
            alt="Live music and event celebration illustration"
            className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-x-4 bottom-4 rounded-2xl border border-white/60 bg-white/85 px-4 py-3 backdrop-blur-md shadow-sm">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-700">
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
              EventPass Live
            </p>
            <p className="mt-0.5 text-xs text-slate-700">
              Reserve front-row seats for concerts, tech summits, sports & theatre.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center bg-white p-6 sm:p-10 md:col-span-6">
          <div className="mb-6 text-center md:text-left">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 text-white shadow-md md:mx-0">
              <LogIn className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Sign In</h1>
            <p className="mt-1 text-sm text-slate-600">
              Access upcoming events and your booked tickets.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Sign In
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600 md:text-left">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-violet-600 hover:text-violet-700">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
