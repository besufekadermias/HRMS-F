import { getPool } from '../config/db.js';

const insertSql = `INSERT INTO employees
  (name, email, department, grade, basic_salary, status, hired_date, qualification, id)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const updateSql = `UPDATE employees SET name = ?, email = ?, department = ?, grade = ?,
  basic_salary = ?, status = ?, hired_date = ?, qualification = ? WHERE id = ?`;

function parameters(row) {
  return [row.name, row.email, row.department, row.grade, row.basic_salary,
    row.status, row.hired_date, row.qualification, row.id];
}

// Only directory fields belong in the SQL table. Portal credentials stay out of it.
export function directoryRow(employee) {
  return {
    id: employee.id,
    name: employee.name,
    email: employee.email,
    department: employee.department,
    grade: employee.grade,
    basic_salary: employee.basicSalary ?? employee.salary ?? 0,
    status: employee.status || 'Active',
    hired_date: employee.hiredDate || employee.joinDate,
    qualification: employee.qualification || '',
  };
}

async function writeRows(connection, { action, rows }, replay = false) {
  for (const row of rows) {
    const { id } = row;
    if (action === 'delete') {
      await connection.execute('DELETE FROM employees WHERE id = ?', [id]);
      continue;
    }
    if (action === 'update' || replay) {
      const [existing] = await connection.execute('SELECT id FROM employees WHERE id = ? FOR UPDATE', [id]);
      if (existing.length) {
        await connection.execute(updateSql, parameters(row));
        continue;
      }
    }
    await connection.execute(insertSql, parameters(row));
  }
}

export async function writeEmployeeChange(change, saveRoster, replay = false) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    await writeRows(connection, change, replay);
    saveRoster();
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      throw Object.assign(new Error('An employee with this ID or email already exists.'), { status: 409 });
    }
    throw error;
  } finally {
    connection.release();
  }
}

export async function backfillEmployees(connection, employees) {
  await connection.beginTransaction();
  let inserted = 0;
  try {
    for (const employee of employees) {
      const [existing] = await connection.execute('SELECT id FROM employees WHERE id = ? FOR UPDATE', [employee.id]);
      if (existing.length) continue;
      await connection.execute(insertSql, parameters(directoryRow(employee)));
      inserted++;
    }
    await connection.commit();
    return inserted;
  } catch (error) {
    await connection.rollback();
    throw error;
  }
}
