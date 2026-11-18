import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { runQuery, getAll, getOne, saveDb } from '../config/database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'aai-asset-mgmt-secret-key-2024';
const ACCESS_TOKEN_EXPIRY = '24h';
const REFRESH_TOKEN_EXPIRY = '7d';

/**
 * Register a new user (admin only)
 */
export async function register(req, res) {
  try {
    const { email, password, role, full_name } = req.body;

    const cleanEmail = email ? email.trim().toLowerCase() : '';

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Valid email address is required'
      });
    }

    // Validate password length
    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Validate full_name
    if (!full_name || full_name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Full name is required'
      });
    }

    // Check if email already exists
    const existingUser = getOne('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        data: null,
        message: 'A user with this email already exists'
      });
    }

    // Hash password
    const salt = bcrypt.genSaltSync(12);
    const password_hash = bcrypt.hashSync(password, salt);

    // Determine role (default to 'user')
    const userRole = role || 'user';

    // Insert user
    runQuery(
      `INSERT INTO users (email, password_hash, password_plain, role, full_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
      [cleanEmail, password_hash, password, userRole, full_name.trim()]
    );

    saveDb();

    // Retrieve the created user (without password_hash)
    const createdUser = getOne(
      'SELECT id, email, role, full_name, is_locked, failed_attempts, last_login, created_at, updated_at FROM users WHERE email = ?',
      [cleanEmail]
    );

    return res.status(201).json({
      success: true,
      data: createdUser,
      message: 'User registered successfully'
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error during registration'
    });
  }
}

/**
 * Login user and return tokens
 */
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Email and password are required'
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Find user by email
    const user = getOne('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!user) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Invalid credentials'
      });
    }

    // Compare password
    const isPasswordValid = bcrypt.compareSync(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Invalid credentials'
      });
    }

    // Reset failed attempts, unlock, and update last login
    runQuery(
      "UPDATE users SET failed_attempts = 0, is_locked = 0, last_login = datetime('now') WHERE id = ?",
      [user.id]
    );

    // Generate tokens
    const accessToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRY }
    );

    const refreshToken = jwt.sign(
      { id: user.id, type: 'refresh' },
      JWT_SECRET,
      { expiresIn: REFRESH_TOKEN_EXPIRY }
    );

    // Store refresh token in user record
    runQuery(
      'UPDATE users SET refresh_token = ? WHERE id = ?',
      [refreshToken, user.id]
    );

    saveDb();

    return res.status(200).json({
      success: true,
      data: {
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          full_name: user.full_name
        }
      },
      message: 'Login successful'
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error during login'
    });
  }
}

/**
 * Refresh access token using refresh token
 */
export async function refreshToken(req, res) {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Refresh token is required'
      });
    }

    // Verify refresh token
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Invalid or expired refresh token'
      });
    }

    // Find user by id AND matching refresh token
    const user = getOne(
      'SELECT id, email, role, full_name FROM users WHERE id = ? AND refresh_token = ?',
      [decoded.id, token]
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Invalid refresh token'
      });
    }

    // Generate new access token
    const accessToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_EXPIRY }
    );

    return res.status(200).json({
      success: true,
      data: { accessToken },
      message: 'Token refreshed successfully'
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error during token refresh'
    });
  }
}

/**
 * Logout user by clearing refresh token
 */
export async function logout(req, res) {
  try {
    runQuery(
      'UPDATE users SET refresh_token = NULL WHERE id = ?',
      [req.user.id]
    );
    saveDb();

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error during logout'
    });
  }
}

/**
 * Get current authenticated user profile
 */
export async function getMe(req, res) {
  try {
    const user = getOne(
      'SELECT id, email, role, full_name, is_locked, failed_attempts, last_login, created_at, updated_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: user,
      message: 'User profile retrieved successfully'
    });
  } catch (error) {
    console.error('Get me error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error'
    });
  }
}

/**
 * Change password for authenticated user
 */
export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'New password must be at least 6 characters long'
      });
    }

    // Get user with password hash
    const user = getOne(
      'SELECT id, password_hash FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        data: null,
        message: 'User not found'
      });
    }

    // Verify current password
    const isCurrentValid = bcrypt.compareSync(currentPassword, user.password_hash);
    if (!isCurrentValid) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Current password is incorrect'
      });
    }

    // Hash new password
    const salt = bcrypt.genSaltSync(12);
    const newHash = bcrypt.hashSync(newPassword, salt);

    // Update password
    runQuery(
      "UPDATE users SET password_hash = ?, password_plain = ?, updated_at = datetime('now') WHERE id = ?",
      [newHash, newPassword, req.user.id]
    );

    saveDb();

    return res.status(200).json({
      success: true,
      data: null,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error during password change'
    });
  }
}

/**
 * Get list of user accounts (Admins and Managers)
 */
export async function getUsers(req, res) {
  try {
    let users;
    if (req.user.role === 'admin') {
      users = getAll(`
        SELECT u.id, u.email, u.role, u.full_name, u.is_locked, u.last_login, u.created_at, e.phone, u.password_plain
        FROM users u
        LEFT JOIN employees e ON e.user_id = u.id
      `);
    } else if (req.user.role === 'manager') {
      users = getAll(`
        SELECT u.id, u.email, u.role, u.full_name, u.is_locked, u.last_login, u.created_at, e.phone, u.password_plain
        FROM users u
        JOIN employees e ON e.user_id = u.id
        WHERE u.role = 'employee'
          AND (
            e.manager_id = (SELECT id FROM employees WHERE email = ?)
            OR e.id IN (SELECT to_employee FROM asset_history WHERE performed_by = ?)
            OR e.id IN (
              SELECT CAST(json_extract(payload, '$.assigned_to') AS INTEGER)
              FROM approvals
              WHERE requested_by = ? AND status = 'approved' AND request_type = 'new_asset'
            )
          )
      `, [req.user.email, req.user.id, req.user.id]);
    } else {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    return res.status(200).json({
      success: true,
      data: users,
      message: 'Users retrieved successfully'
    });
  } catch (error) {
    console.error('Get users error:', error);
    return res.status(500).json({
      success: false,
      data: null,
      message: 'Internal server error'
    });
  }
}

/**
 * Delete a user account (Admins only)
 */
export async function deleteUser(req, res) {
  try {
    const { id } = req.params;
    
    // Prevent self-deletion
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own user account'
      });
    }

    runQuery('DELETE FROM users WHERE id = ?', [id]);
    saveDb();

    return res.status(200).json({
      success: true,
      message: 'User account deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
}

/**
 * Reset a user's password (Admins only)
 */
export async function resetPassword(req, res) {
  try {
    const { id } = req.params;
    const user = getOne('SELECT id, email, role FROM users WHERE id = ?', [id]);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let defaultPassword = 'Password@123';
    if (user.role === 'employee') {
      const emp = getOne('SELECT phone FROM employees WHERE user_id = ?', [id]);
      if (emp && emp.phone) {
        defaultPassword = emp.phone.trim();
      }
    } else if (user.role === 'manager' || user.role === 'admin') {
      defaultPassword = 'Admin@123';
    }

    const salt = bcrypt.genSaltSync(12);
    const hash = bcrypt.hashSync(defaultPassword, salt);
    runQuery('UPDATE users SET password_hash = ?, password_plain = ? WHERE id = ?', [hash, defaultPassword, id]);
    saveDb();

    return res.status(200).json({
      success: true,
      message: `Password reset successfully to default: ${defaultPassword}`
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
}

/**
 * Reset system database - Delete all transactional data (Admins only)
 */
export async function resetDatabase(req, res) {
  try {
    // Delete data from transactional tables in proper order
    runQuery('DELETE FROM assets');
    runQuery('DELETE FROM asset_history');
    runQuery('DELETE FROM maintenance_records');
    runQuery('DELETE FROM requests');
    runQuery('DELETE FROM approvals');
    runQuery('DELETE FROM notifications');
    runQuery('DELETE FROM audit_logs');
    
    // Clear employees but retain administrative profiles linked to user accounts
    runQuery('DELETE FROM employees WHERE user_id NOT IN (SELECT id FROM users WHERE role IN ("admin", "manager"))');

    saveDb();

    return res.status(200).json({
      success: true,
      message: 'All system transaction data has been successfully reset.'
    });
  } catch (error) {
    console.error('Reset database error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to reset system database'
    });
  }
}
