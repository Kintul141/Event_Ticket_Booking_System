process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

jest.mock('../../models/User');
jest.mock('../../utils/password');
jest.mock('../../utils/jwt');

const User = require('../../models/User');
const { hashPassword, comparePassword } = require('../../utils/password');
const { signToken } = require('../../utils/jwt');
const {
  AuthenticationError,
  ConflictError,
  ForbiddenError,
  ValidationError,
} = require('../../utils/AppError');
const { registerUser, loginUser } = require('../../services/authService');

describe('Auth Service — Registration & Fail Cases', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers a valid user, hashes password, enforces role "user", and returns safe user + JWT', async () => {
    User.findOne.mockResolvedValue(null);
    hashPassword.mockResolvedValue('$2b$10$hashedpw');
    User.create.mockResolvedValue({
      _id: 'user123',
      name: 'Alice Johnson',
      email: 'alice@example.com',
      role: 'user',
      toJSON: () => ({
        _id: 'user123',
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
      }),
    });
    signToken.mockReturnValue('signed.jwt.token');

    const result = await registerUser({
      name: '  Alice Johnson  ',
      email: '  ALICE@Example.com ',
      password: 'password123',
    });

    expect(User.findOne).toHaveBeenCalledWith({ email: 'alice@example.com' });
    expect(hashPassword).toHaveBeenCalledWith('password123');
    expect(User.create).toHaveBeenCalledWith({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      passwordHash: '$2b$10$hashedpw',
      role: 'user',
    });
    expect(signToken).toHaveBeenCalledWith({ userId: 'user123', role: 'user' });
    expect(result).toEqual({
      user: {
        _id: 'user123',
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'user',
      },
      token: 'signed.jwt.token',
    });
  });

  it('throws ConflictError when registering a duplicate email', async () => {
    User.findOne.mockResolvedValue({ _id: 'existing123', email: 'dup@example.com' });

    await expect(
      registerUser({
        name: 'Duplicate User',
        email: 'DUP@example.com',
        password: 'password123',
      })
    ).rejects.toThrow(ConflictError);

    expect(User.create).not.toHaveBeenCalled();
  });

  it('throws ForbiddenError when public registration attempts to assign admin role', async () => {
    await expect(
      registerUser({
        name: 'Escalation User',
        email: 'admin-attempt@example.com',
        password: 'password123',
        role: 'admin',
      })
    ).rejects.toThrow(ForbiddenError);

    expect(User.findOne).not.toHaveBeenCalled();
    expect(User.create).not.toHaveBeenCalled();
  });

  it('throws ValidationError for invalid name, invalid email, or short password', async () => {
    await expect(
      registerUser({ name: 'A', email: 'valid@example.com', password: 'password123' })
    ).rejects.toThrow(ValidationError);

    await expect(
      registerUser({ name: 'Valid Name', email: 'not-an-email', password: 'password123' })
    ).rejects.toThrow(ValidationError);

    await expect(
      registerUser({ name: 'Valid Name', email: 'valid@example.com', password: '123' })
    ).rejects.toThrow(ValidationError);

    expect(User.create).not.toHaveBeenCalled();
  });

  it('throws ValidationError when non-string or object-injection payloads are supplied', async () => {
    await expect(
      registerUser({ name: 'Alice', email: { $ne: '' }, password: 'password123' })
    ).rejects.toThrow(ValidationError);

    await expect(
      registerUser({ name: ['Alice'], email: 'alice@example.com', password: 123456 })
    ).rejects.toThrow(ValidationError);

    expect(User.findOne).not.toHaveBeenCalled();
    expect(User.create).not.toHaveBeenCalled();
  });
});

describe('Auth Service — Login & Fail Cases', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('authenticates a valid user and returns safe user + JWT', async () => {
    const mockUser = {
      _id: 'user456',
      name: 'Bob Smith',
      email: 'bob@example.com',
      passwordHash: '$2b$10$storedhash',
      role: 'user',
      toJSON: () => ({
        _id: 'user456',
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'user',
      }),
    };
    const selectMock = jest.fn().mockResolvedValue(mockUser);
    User.findOne.mockReturnValue({ select: selectMock });
    comparePassword.mockResolvedValue(true);
    signToken.mockReturnValue('login.jwt.token');

    const result = await loginUser({
      email: '  BOB@Example.com ',
      password: 'secret123',
    });

    expect(User.findOne).toHaveBeenCalledWith({ email: 'bob@example.com' });
    expect(selectMock).toHaveBeenCalledWith('+passwordHash');
    expect(comparePassword).toHaveBeenCalledWith('secret123', '$2b$10$storedhash');
    expect(signToken).toHaveBeenCalledWith({ userId: 'user456', role: 'user' });
    expect(result).toEqual({
      user: {
        _id: 'user456',
        name: 'Bob Smith',
        email: 'bob@example.com',
        role: 'user',
      },
      token: 'login.jwt.token',
    });
  });

  it('throws AuthenticationError when email is not found', async () => {
    const selectMock = jest.fn().mockResolvedValue(null);
    User.findOne.mockReturnValue({ select: selectMock });

    await expect(
      loginUser({ email: 'nobody@example.com', password: 'secret123' })
    ).rejects.toThrow(AuthenticationError);
    expect(comparePassword).not.toHaveBeenCalled();
  });

  it('throws AuthenticationError when password does not match', async () => {
    const selectMock = jest.fn().mockResolvedValue({
      _id: 'user456',
      email: 'bob@example.com',
      passwordHash: '$2b$10$storedhash',
      role: 'user',
    });
    User.findOne.mockReturnValue({ select: selectMock });
    comparePassword.mockResolvedValue(false);

    await expect(
      loginUser({ email: 'bob@example.com', password: 'wrong-password' })
    ).rejects.toThrow(AuthenticationError);
  });

  it('throws ValidationError when email or password is missing or non-string', async () => {
    await expect(loginUser({ email: '', password: 'secret123' })).rejects.toThrow(ValidationError);
    await expect(loginUser({ email: { $ne: '' }, password: 'secret123' })).rejects.toThrow(ValidationError);
    await expect(loginUser({ email: 'bob@example.com', password: 123456 })).rejects.toThrow(ValidationError);
    expect(User.findOne).not.toHaveBeenCalled();
  });
});
