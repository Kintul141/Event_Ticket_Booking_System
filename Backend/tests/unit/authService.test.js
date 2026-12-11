process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

jest.mock('../../models/User');
jest.mock('../../utils/password');
jest.mock('../../utils/jwt');

const User = require('../../models/User');
const { hashPassword } = require('../../utils/password');
const { signToken } = require('../../utils/jwt');
const { ConflictError, ForbiddenError, ValidationError } = require('../../utils/AppError');
const { registerUser } = require('../../services/authService');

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
