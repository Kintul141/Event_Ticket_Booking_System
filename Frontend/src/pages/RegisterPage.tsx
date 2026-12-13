// User registration page with split artwork showcase, React Hook Form, Zod validation, and AuthContext.
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { EventDoodles } from '../components/layout/EventDoodles';
import { Button, Input } from '../components/ui';
import { AUTH_ILLUSTRATION_IMAGE_URL } from '../config/theme';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { registerSchema, type RegisterFormValues } from '../schemas/authSchemas';
import { getApiErrorMessage } from '../types/api';

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const createdUser = await registerAccount(values);
      toast.success(`Welcome to EventPass, ${createdUser.name}!`);
      navigate('/events', { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to create account'));
    }
  };

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden bg-gradient-to-br from-white via-slate-50 to-violet-50/50 px-4 py-10 sm:px-6">
      <EventDoodles variant="subtle" />

      <div className="relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xl md:grid-cols-12 animate-fade-in-up">
        <div className="relative hidden md:col-span-6 md:flex flex-col justify-between overflow-hidden border-r border-slate-100 bg-gradient-to-b from-white via-violet-50/30 to-white p-6">
          <div className="flex flex-1 items-center justify-center">
            <img
              src={AUTH_ILLUSTRATION_IMAGE_URL}
              alt="Live music and event celebration doodle"
              className="max-h-80 w-full object-contain transition-transform duration-500 hover:scale-[1.03]"
            />
          </div>
          
        </div>

        <div className="flex flex-col justify-center bg-white p-6 sm:p-10 md:col-span-6">
          <div className="mb-6 text-center md:text-left">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 text-white shadow-md md:mx-0">
              <UserPlus className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Create Account</h1>
            <p className="mt-1 text-sm text-slate-600">
              Join EventPass to book tickets in seconds.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              autoComplete="name"
              placeholder="Alice Johnson"
              error={errors.name?.message}
              {...register('name')}
            />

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
              autoComplete="new-password"
              placeholder="At least 6 characters"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600 md:text-left">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-violet-600 hover:text-violet-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
