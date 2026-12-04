import styled, { css } from "styled-components";

const StyledBtn = styled.button`
  width: 100%;
  height: 50px;
  color: white;
  background-color: var(--muted-btn);
  font-size: 15px;
  font-weight: 700;
  border: none;
  border-radius: 18px;
  cursor: not-allowed;

  /* $ 접두사(transient prop): 스타일에만 쓰이고 DOM으로 전달되지 않음 */
  ${({ $enabled }) =>
    $enabled &&
    css`
      background-color: var(--primary);
      cursor: pointer;

      &:active {
        background-color: var(--primary-active);
      }
    `}
`;

const Button = ({ enabled, onClick, children, type = "button" }) => {
  return (
    <StyledBtn
      type={type}
      $enabled={enabled}
      disabled={!enabled}
      onClick={onClick}
    >
      {children}
    </StyledBtn>
  );
};

export default Button;
